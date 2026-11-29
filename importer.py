"""Emkay Blocks: an OpenVoiceOS skill's Python, read for blocks (emkay-voice/blocks#8).

Runs in Emkay (Pyodide), sent by importer.js: analyze(source, reserved) -> JSON.
It reads the skill's class with ast and says, for each padatious intent
handler (@intent_handler("x.intent")) – and for initialize(), stop() and
shutdown(), which become "when Emkay starts", "when someone says stop" and
"when the skill closes" (#23) – what its blocks are:

  {"say": name, "data": {placeholder: {"slot": k} | {"var": v}}}   self.speak_dialog("name", {...})
  {"text": "..."}                                                   self.speak("...")
  {"code": "...", "slots": [k], "name": "..."}                      the rest, as your own block

In the code, self is skill (an own block's first parameter), the handler's
local variables are the skill's variables (skill.x – what the blocks make
too), message.data.get("k") is an input of the block (what was said for
{k}), and self.helper(a) / helper(a) are calls of the own blocks the
class's other methods and the module's functions become. The folder of the
skill's Python (dirname(__file__), Path(__file__).parent, self.root_dir) is
skill_folder(skill): an own block with the skill's files – its sounds and
pictures – as they were there (#24). A value the module works out when it
loads (CORE_DATA = _load_core_data()) is a value block, worked out the
first time it is asked for and kept; plain values (DEFAULT_X = 5) are put
first in each block that uses them. What can't be a block – Adapt intents,
events, fallbacks … – is in "skipped".
"""
import ast
import json
import re

HANDLER_DECORATORS = {"intent_handler", "intent_file_handler"}
# what a skill's class has that is not a helper: run by OVOS, not by a sentence
LIFECYCLE = {
    "__init__", "initialize", "stop", "stop_session", "shutdown", "converse", "can_converse",
    "on_settings_changed", "handle_settings_change", "default_shutdown", "can_answer",
    "CQS_match_query_phrase", "CQS_action", "get_intro_message", "runtime_requirements",
}
# what OpenVoiceOS runs that has a block (#23): when the skill starts, someone
# says stop, the skill closes. can_stop() is the stop block's "if", a block of its own.
STARTERS = {"initialize": "start", "stop": "stop", "shutdown": "close"}
DIALOG_CALLS = {"speak_dialog", "get_response", "ask_yesno", "ask_selection", "translate",
                "translate_list", "translate_namedvalues", "find_resource"}


def pyname(s):
    """The same as pyName in blocks/core.js (ASCII; a block's function name)."""
    s = str(s or "").lower()
    for a, b in (("æ", "ae"), ("ø", "oe"), ("å", "aa"), ("ß", "ss")):
        s = s.replace(a, b)
    import unicodedata
    s = "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
    s = re.sub(r"[^a-z0-9]+", "_", s).strip("_")
    return "my_block" if not s else ("block_" + s if s[0].isdigit() else s)


def words(name):
    """handle_roll_a_dice -> "roll a dice"; _get_days -> "get days"."""
    n = re.sub(r"^(handle_|_+)", "", name)
    n = re.sub(r"_intent$", "", n)
    return n.replace("_", " ").strip() or name


def is_self_call(node, names=None):
    """self.<name>(…)"""
    return (isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute)
            and isinstance(node.func.value, ast.Name) and node.func.value.id == "self"
            and (names is None or node.func.attr in names))


def adapt_of(call):
    """IntentBuilder("x").require("A").optionally("B").one_of("C", "D") -> what it needs, or None."""
    need, optional, one_of = [], [], []
    n = call
    while isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute):
        args = [a.value for a in n.args if isinstance(a, ast.Constant) and isinstance(a.value, str)]
        if n.func.attr == "require" and args:
            need.insert(0, args[0])
        elif n.func.attr == "optionally" and args:
            optional.insert(0, args[0])
        elif n.func.attr == "one_of" and args:
            one_of.insert(0, args)
        elif n.func.attr not in ("build", "exclude"):
            return None
        n = n.func.value
    if not (isinstance(n, ast.Call) and (getattr(n.func, "id", None) or getattr(n.func, "attr", None)) == "IntentBuilder"
            and n.args and isinstance(n.args[0], ast.Constant)):
        return None
    if not need and not one_of:
        return None
    return {"name": str(n.args[0].value), "require": need, "optionally": optional, "one_of": one_of}


def slot_of(node):
    """message.data.get("k"[, …]) / message.data["k"] -> "k"."""
    if (isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr == "get"
            and isinstance(node.func.value, ast.Attribute) and node.func.value.attr == "data"
            and isinstance(node.func.value.value, ast.Name) and node.func.value.value.id == "message"
            and node.args and isinstance(node.args[0], ast.Constant) and isinstance(node.args[0].value, str)):
        return node.args[0].value
    if (isinstance(node, ast.Subscript) and isinstance(node.value, ast.Attribute) and node.value.attr == "data"
            and isinstance(node.value.value, ast.Name) and node.value.value.id == "message"
            and isinstance(node.slice, ast.Constant) and isinstance(node.slice.value, str)):
        return node.slice.value
    return None


def assigned_names(body):
    """Names a function body assigns (not in nested functions or comprehensions)."""
    out = []

    def targets(t):
        if isinstance(t, ast.Name):
            out.append(t.id)
        elif isinstance(t, (ast.Tuple, ast.List)):
            for e in t.elts:
                targets(e)
        elif isinstance(t, ast.Starred):
            targets(t.value)

    def visit(stmts):
        for s in stmts:
            if isinstance(s, (ast.Assign,)):
                for t in s.targets:
                    targets(t)
            elif isinstance(s, (ast.AugAssign, ast.AnnAssign)):
                targets(s.target)
            elif isinstance(s, (ast.For, ast.AsyncFor)):
                targets(s.target)
            elif isinstance(s, (ast.With, ast.AsyncWith)):
                for i in s.items:
                    if i.optional_vars is not None:
                        targets(i.optional_vars)
            elif isinstance(s, ast.Try):
                for h in s.handlers:
                    if h.name:
                        out.append(h.name)
            for field in ("body", "orelse", "finalbody"):
                visit(getattr(s, field, []) or [])
            for h in getattr(s, "handlers", []) or []:
                visit(h.body)
    visit(body)
    return list(dict.fromkeys(out))


#: the own block that is the skill's folder (#24): its files – sounds, pictures – as they were next
#: to its Python, unpacked from the skill's media/ (importer.js makes it)
FOLDER = "skill_folder"


def is_file_dir(node):
    """dirname(__file__), os.path.dirname(os.path.abspath(__file__)) …: the folder of the skill's Python."""
    if not (isinstance(node, ast.Call) and len(node.args) == 1):
        return False
    f = node.func
    name = f.attr if isinstance(f, ast.Attribute) else getattr(f, "id", None)
    if name != "dirname":
        return False
    a = node.args[0]
    while isinstance(a, ast.Call) and len(a.args) == 1 and (getattr(a.func, "attr", None) or getattr(a.func, "id", None)) in ("abspath", "realpath"):
        a = a.args[0]
    return isinstance(a, ast.Name) and a.id == "__file__"


def is_path_parent(node):
    """Path(__file__).parent, Path(__file__).resolve().parent: the same, as a Path."""
    if not (isinstance(node, ast.Attribute) and node.attr == "parent"):
        return False
    v = node.value
    if isinstance(v, ast.Call) and isinstance(v.func, ast.Attribute) and v.func.attr in ("resolve", "absolute") and not v.args:
        v = v.func.value
    return (isinstance(v, ast.Call) and (getattr(v.func, "id", None) or getattr(v.func, "attr", None)) == "Path"
            and len(v.args) == 1 and isinstance(v.args[0], ast.Name) and v.args[0].id == "__file__")


class Rewrite(ast.NodeTransformer):
    """A handler's or helper's code as an own block's: see the module's docstring."""

    def __init__(self, helpers, funcs, local_attr, slots, props=None):
        self.helpers, self.funcs, self.local_attr, self.slots = helpers, funcs, local_attr, slots
        self.props = props or {}
        self.problems = []

    def folder(self):
        self.problems.append("folder")
        return ast.Call(ast.Name(FOLDER, ast.Load()), [ast.Name("skill", ast.Load())], [])

    def visit_Call(self, node):
        if is_file_dir(node):                          # dirname(__file__) -> skill_folder(skill)
            return ast.copy_location(self.folder(), node)
        if is_self_call(node, self.helpers):          # self.helper(a) -> helper(skill, a)
            new = ast.Call(func=ast.Name(self.helpers[node.func.attr], ast.Load()),
                           args=[ast.Name("skill", ast.Load())] + node.args, keywords=node.keywords)
            return self.generic_visit(ast.copy_location(new, node))
        if isinstance(node.func, ast.Name) and node.func.id in self.funcs:   # helper(a) -> helper(skill, a)
            new = ast.Call(func=ast.Name(self.funcs[node.func.id], ast.Load()),
                           args=[ast.Name("skill", ast.Load())] + node.args, keywords=node.keywords)
            return self.generic_visit(ast.copy_location(new, node))
        k = slot_of(node)
        if k is not None:
            self.slots.setdefault(k, pyname(k))
            default = node.args[1] if len(node.args) > 1 else None
            name = ast.Name(self.slots[k], ast.Load())
            if default is None:
                return ast.copy_location(name, node)
            # what was said, or the default when nothing was
            return ast.copy_location(ast.BoolOp(ast.Or(), [name, self.visit(default)]), node)
        return self.generic_visit(node)

    def visit_Subscript(self, node):
        k = slot_of(node)
        if k is not None:
            self.slots.setdefault(k, pyname(k))
            return ast.copy_location(ast.Name(self.slots[k], ast.Load()), node)
        return self.generic_visit(node)

    def visit_Attribute(self, node):
        if is_path_parent(node):                       # Path(__file__).parent -> Path(skill_folder(skill))
            v = node.value
            if isinstance(v.func, ast.Attribute) and v.func.attr in ("resolve", "absolute"):
                v = v.func.value                       # Path(__file__).resolve() -> Path(__file__)
            return ast.copy_location(ast.Call(v.func, [self.folder()], []), node)
        if (isinstance(node.value, ast.Name) and node.value.id == "self" and node.attr in ("root_dir", "res_dir")
                and isinstance(node.ctx, ast.Load)):
            return ast.copy_location(self.folder(), node)
        if (isinstance(node.value, ast.Name) and node.value.id == "self" and node.attr in self.props
                and isinstance(node.ctx, ast.Load)):
            return ast.copy_location(ast.Call(ast.Name(self.props[node.attr], ast.Load()), [ast.Name("skill", ast.Load())], []), node)
        if (isinstance(node.value, ast.Name) and node.value.id == "self" and node.attr in self.helpers
                and isinstance(node.ctx, ast.Load)):
            # a method handed on, not called (a timer's callback): the own block, with the skill
            fn = self.helpers[node.attr]
            return ast.copy_location(ast.parse(f"lambda *args, **kwargs: {fn}(skill, *args, **kwargs)", mode="eval").body, node)
        return self.generic_visit(node)

    computed = {}   # the module's worked-out values: name -> its value block (analyze sets it)

    def visit_Name(self, node):
        if node.id == "self":
            return ast.copy_location(ast.Name("skill", node.ctx), node)
        if node.id in self.computed and isinstance(node.ctx, ast.Load):
            return ast.copy_location(ast.Call(ast.Name(self.computed[node.id], ast.Load()), [ast.Name("skill", ast.Load())], []), node)
        if node.id in self.local_attr:
            return ast.copy_location(ast.Attribute(ast.Name("skill", ast.Load()), self.local_attr[node.id], node.ctx), node)
        if node.id == "message":
            self.problems.append("message")
        return node

    # a nested function or lambda keeps its own names
    def visit_Lambda(self, node):
        return node


def analyze(source, reserved=()):
    tree = ast.parse(source)
    reserved = set(reserved)

    def attr(name):   # a variable's name on the skill (generator.js varAttr)
        return name.lstrip("_") + "_" if (name in reserved or name.startswith("handle_") or name.startswith("_")) else name

    imports = {}      # name -> the import line that brings it
    consts = {}       # name -> its assignment line (a plain value)
    computed_nodes = {}   # name -> its value, worked out when the module loads: a value block of its own
    funcs = {}        # module function -> own block function name
    func_nodes = []
    for node in tree.body:
        if isinstance(node, ast.Import):
            for a in node.names:
                imports[(a.asname or a.name).split(".")[0]] = ast.unparse(ast.Import([a]))
        elif isinstance(node, ast.ImportFrom) and node.module and node.level == 0:
            for a in node.names:
                if a.name != "*":
                    imports[a.asname or a.name] = ast.unparse(ast.ImportFrom(node.module, [a], 0))
        elif isinstance(node, ast.Assign) and all(isinstance(t, ast.Name) for t in node.targets):
            try:
                ast.literal_eval(node.value)   # a plain value: put first in each block that uses it
                for t in node.targets:
                    consts[t.id] = ast.unparse(node)
            except Exception:                  # worked out (CORE_DATA = _load_core_data()): a value block, once
                for t in node.targets:
                    computed_nodes[t.id] = node.value
        elif isinstance(node, ast.FunctionDef):
            func_nodes.append(node)
    skill_cls = next((n for n in tree.body if isinstance(n, ast.ClassDef) and any(
        (isinstance(b, ast.Name) and b.id.endswith("Skill")) or (isinstance(b, ast.Attribute) and b.attr.endswith("Skill"))
        for b in n.bases)), None)
    if skill_cls is None:
        return {"ok": False, "error": "no_skill_class"}

    used_names = set()
    for f in func_nodes:
        used_names.add(f.name)
    for f in func_nodes:
        funcs[f.name] = pyname(words(f.name))

    handlers, helper_nodes, skipped = [], [], []
    for node in skill_cls.body:
        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            if not (isinstance(node, ast.Expr) and isinstance(node.value, ast.Constant)):
                skipped.append({"what": "class", "name": ast.unparse(node).split("\n")[0][:60]})
            continue
        decos = []
        for d in node.decorator_list:
            fn = d.func if isinstance(d, ast.Call) else d
            decos.append((fn.attr if isinstance(fn, ast.Attribute) else getattr(fn, "id", "?"), d))
        intent = None
        for name, d in decos:
            if name in HANDLER_DECORATORS and isinstance(d, ast.Call) and d.args:
                a = d.args[0]
                if isinstance(a, ast.Constant) and isinstance(a.value, str) and a.value.endswith(".intent"):
                    intent = a.value[:-len(".intent")]
                elif adapt_of(a):
                    # an Adapt intent (keywords): its words become sentences (importer.js) – "tell me about {country}"
                    intent = {"adapt": adapt_of(a)}
                else:
                    skipped.append({"what": "adapt", "name": node.name})
                    intent = False
        kinds = {name for name, _ in decos}
        if intent:
            handlers.append((intent, node))
        elif intent is False:
            continue
        elif not decos and node.name in STARTERS:
            handlers.append((None, node))      # a starter (#23): its blocks are made as a handler's
        elif not decos and node.name == "can_stop":
            helper_nodes.append(node)          # the stop block's "if": a block of its own
        elif "common_query" in kinds and not intent:
            # answers questions (@common_query): the answer is an own block – "when someone asks something"
            node._emkay = {"common_query"}
            helper_nodes.append(node)
            skipped.append({"what": "common_query", "name": node.name})
        elif node.name not in LIFECYCLE and kinds and kinds <= {"staticmethod", "property", "classmethod"}:
            node._emkay = kinds        # helpers too: self.x / self.f() become calls of own blocks
            helper_nodes.append(node)
        elif decos or node.name in LIFECYCLE or node.name.startswith("__"):
            skipped.append({"what": decos[0][0] if decos else "lifecycle", "name": node.name})
        else:
            helper_nodes.append(node)
    helpers = {n.name: pyname(words(n.name)) for n in helper_nodes}
    computed = {k: pyname(words(k)) for k in computed_nodes}
    props = {}
    taken = set()
    for table in (helpers, funcs, computed):
        for k, v in table.items():
            while v in taken:
                v += "_2"
            table[k] = v
            taken.add(v)
    props.update({n.name: helpers[n.name] for n in helper_nodes if "property" in getattr(n, "_emkay", ())})
    for k in props:
        helpers.pop(k, None)     # read as self.x, not called
    Rewrite.computed = computed  # CORE_DATA -> core_data(skill)

    dialog_refs, voc_refs = set(), set()

    def refs(nodes):
        for n in nodes:
            for c in ast.walk(n):
                if isinstance(c, ast.Call) and isinstance(c.func, ast.Attribute):
                    if c.func.attr in DIALOG_CALLS and c.args:   # also "confess" if … else "deny"
                        for n in ast.walk(c.args[0]):
                            if isinstance(n, ast.Constant) and isinstance(n.value, str):
                                dialog_refs.add(n.value.rsplit(".", 1)[0])
                    if c.func.attr in ("voc_match", "voc_list") and len(c.args) > 1 and isinstance(c.args[1], ast.Constant) and isinstance(c.args[1].value, str):
                        voc_refs.add(c.args[1].value)

    def needs(code_nodes, params=()):
        """The module's imports and constants the code uses, as lines to put first."""
        names = {n.id for c in code_nodes for n in ast.walk(c) if isinstance(n, ast.Name)} - set(params)
        lines = [imports[n] for n in sorted(names) if n in imports]
        lines += [consts[n] for n in sorted(names) if n in consts and n not in imports]
        return list(dict.fromkeys(lines))

    def block_code(stmts, rw):
        body = [rw.visit(ast.parse(ast.unparse(s)).body[0]) for s in stmts]
        for s in body:
            ast.fix_missing_locations(s)
        pre = needs(stmts)
        return "\n".join(pre + ([""] if pre else []) + [ast.unparse(s) for s in body])

    def is_super_call(s):
        """super().initialize() / super().stop() …: what OVOSSkill does itself, and the blocks' skill too."""
        c = s.value if isinstance(s, ast.Expr) else None
        return (isinstance(c, ast.Call) and isinstance(c.func, ast.Attribute) and isinstance(c.func.value, ast.Call)
                and isinstance(c.func.value.func, ast.Name) and c.func.value.func.id == "super")

    out_handlers, out_starters, problems = [], [], []
    uses_folder = [False]   # the code looks next to its Python for its files (#24)
    for intent, node in handlers:
        body = list(node.body)
        if body and isinstance(body[0], ast.Expr) and isinstance(body[0].value, ast.Constant) and isinstance(body[0].value.value, str):
            body = body[1:]
        body = [s for s in body if not is_super_call(s)]
        params = [a.arg for a in node.args.args[1:]]
        local_attr = {n: attr(n) for n in assigned_names(body) if n not in params}
        refs(body)
        steps, pending, slots = [], [], {}

        def flush():
            nonlocal pending
            if pending:
                rw = Rewrite(helpers, funcs, local_attr, slots, props)
                code = block_code(pending, rw)
                used = sorted({k for k, v in slots.items() if re.search(rf"\b{v}\b", code)})
                steps.append({"code": code, "slots": used, "message": "message" in rw.problems})
                uses_folder[0] |= "folder" in rw.problems
                pending = []

        # from the first statement that can return, the rest stays one block: a
        # return in an own block would end only the block, not the sentence
        cut = next((i for i, s in enumerate(body) if any(isinstance(n, ast.Return) for n in ast.walk(s))), len(body))
        for i, s in enumerate(body):
            if i >= cut:
                pending.append(s)
                continue
            call = s.value if isinstance(s, ast.Expr) else None
            if call is not None and is_self_call(call, {"speak_dialog"}) and call.args \
                    and isinstance(call.args[0], ast.Constant) and isinstance(call.args[0].value, str):
                data_node = call.args[1] if len(call.args) > 1 else next((k.value for k in call.keywords if k.arg == "data"), None)
                if data_node is None or isinstance(data_node, ast.Dict) and all(
                        isinstance(k, ast.Constant) and isinstance(k.value, str) for k in data_node.keys):
                    data, pre = {}, []
                    for k, v in zip(data_node.keys if data_node else [], data_node.values if data_node else []):
                        key = k.value
                        if slot_of(v) == key:
                            data[key] = {"slot": key}
                        else:
                            data[key] = {"var": key}
                            if not (isinstance(v, ast.Name) and v.id == key):
                                pre.append(ast.Assign([ast.Name(key, ast.Store())], v, lineno=0))
                    for p in pre:
                        local_attr.setdefault(p.targets[0].id, attr(p.targets[0].id))
                    pending += pre
                    flush()
                    steps.append({"say": call.args[0].value.rsplit(".", 1)[0], "data": data})
                    continue
            if call is not None and is_self_call(call, {"speak"}) and call.args \
                    and isinstance(call.args[0], ast.Constant) and isinstance(call.args[0].value, str):
                flush()
                steps.append({"text": call.args[0].value})
                continue
            pending.append(s)
        flush()
        adapt = intent.get("adapt") if isinstance(intent, dict) else None
        if adapt:
            intent = "adapt:" + adapt["name"]
        out = {"intent": intent, "name": node.name, "words": words(node.name), "steps": steps, "adapt": adapt,
               "vars": {k: v for k, v in local_attr.items()}}
        if intent is None:
            out["starter"] = STARTERS[node.name]
            out["words"] = {"start": "set up", "stop": "stop", "close": "tidy up"}[out["starter"]]
            out_starters.append(out)
        else:
            out_handlers.append(out)

    out_helpers = []
    for node in helper_nodes + func_nodes:
        is_method = node in helper_nodes
        static = "staticmethod" in getattr(node, "_emkay", ())
        args = [a.arg for a in node.args.args[1 if is_method and not static else 0:]]
        # the inputs' defaults – those that are plain values; a call without them still works
        defaults = {}
        for a, d in zip(node.args.args[len(node.args.args) - len(node.args.defaults):], node.args.defaults):
            try:
                ast.literal_eval(d)
                defaults[a.arg] = ast.unparse(d)
            except Exception:
                defaults[a.arg] = "None"
        if is_method and node.name == "can_stop":   # the stop block's "if": no input for a message it doesn't read
            args = [a for a in args if any(isinstance(n, ast.Name) and n.id == a for s in node.body for n in ast.walk(s))]
        body = list(node.body)
        doc = None
        if body and isinstance(body[0], ast.Expr) and isinstance(body[0].value, ast.Constant) and isinstance(body[0].value.value, str):
            doc, body = body[0].value.value, body[1:]
        refs(body)
        rw = Rewrite(helpers, funcs, {}, {}, props)
        code = block_code(body or [ast.Pass()], rw)
        uses_folder[0] |= "folder" in rw.problems
        returns = any(isinstance(n, ast.Return) and n.value is not None for s in body for n in ast.walk(s))
        fname = props.get(node.name) or (helpers if is_method else funcs)[node.name]
        out_helpers.append({"name": node.name, "fname": fname, "can_stop": is_method and node.name == "can_stop",
                            "answers": "common_query" in getattr(node, "_emkay", ()), "words": fname.replace("_", " "), "inputs": args,
                            "defaults": {a: defaults[a] for a in args if a in defaults},
                            "code": code, "doc": " ".join((doc or "").split()), "value": returns, "message": "message" in rw.problems and "message" not in args})

    # the module's worked-out values (CORE_DATA = _load_core_data()): a value block each, worked out
    # the first time it is asked for and kept – as the module did when it loaded
    for name, value in computed_nodes.items():
        fname = computed[name]
        rw = Rewrite(helpers, funcs, {}, {}, props)
        expr = rw.visit(ast.parse(ast.unparse(value), mode="eval").body)
        ast.fix_missing_locations(expr)
        uses_folder[0] |= "folder" in rw.problems
        pre = needs([value])
        code = "\n".join(pre + ([""] if pre else []) + [
            f"if not hasattr({fname}, \"value\"):",
            f"    {fname}.value = {ast.unparse(expr)}",
            f"return {fname}.value"])
        out_helpers.append({"name": name, "fname": fname, "can_stop": False, "words": fname.replace("_", " "), "inputs": [],
                            "defaults": {}, "code": code, "value": True, "message": False,
                            "doc": f"{name} in the skill's Python: worked out the first time it is asked for, and kept."})

    # the kinds of skill it is besides intents (#1): answers questions, a fallback, plays things
    kinds = sorted({{"common_query": "asked", "fallback_handler": "nobody", "ocp_search": "play"}[s["what"]]
                    for s in skipped if s["what"] in ("common_query", "fallback_handler", "ocp_search")})
    # what it plays: a list at the top of (name, [other words], "https://stream", "picture"?)
    stations = []
    for node in tree.body if "play" in kinds else []:
        if not (isinstance(node, ast.Assign) and isinstance(node.value, (ast.List, ast.Tuple))):
            continue
        try:
            rows = ast.literal_eval(node.value)
        except Exception:
            continue
        found = []
        for r in rows:
            urls = [x for x in r[1:] if isinstance(x, str) and re.match(r"https?://", x)] \
                if isinstance(r, (tuple, list)) and r and isinstance(r[0], str) else []
            if not urls:
                break
            others = next((list(x) for x in r[1:] if isinstance(x, (list, tuple)) and all(isinstance(w, str) for w in x)), [])
            found.append({"name": r[0], "words": others, "url": urls[0], "image": urls[1] if len(urls) > 1 else ""})
        else:
            if found:
                stations = found
                break
    return {"ok": True, "class": skill_cls.name, "handlers": out_handlers, "starters": out_starters, "helpers": out_helpers,
            "uses_folder": uses_folder[0],
            "kinds": kinds, "stations": stations,
            "skipped": skipped, "problems": problems, "dialogs": sorted(dialog_refs), "vocs": sorted(voc_refs)}


if __name__ == "__main__":
    import sys
    print(json.dumps(analyze(open(sys.argv[1]).read()), indent=1, ensure_ascii=False))
