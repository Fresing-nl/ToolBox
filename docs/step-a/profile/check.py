# Checks Fresing's profile against the schema, and that broken copies are refused (task 0013, a design study:
# the real check moves into the app's tests with the first build task). python3 docs/step-a/profile/check.py
import copy, json, pathlib, sys
import jsonschema

HERE = pathlib.Path(__file__).resolve().parent
schema = json.loads((HERE / 'profile.schema.json').read_text(encoding='utf-8'))
jsonschema.Draft202012Validator.check_schema(schema)
v = jsonschema.Draft202012Validator(schema)
good = json.loads((HERE / 'fresing' / 'profile.json').read_text(encoding='utf-8'))
errors = [e.message for e in v.iter_errors(good)]
print('fresing/profile.json:', 'valid' if not errors else errors)
bad = 0 if not errors else 1

def broken(why, change):
    global bad
    doc = copy.deepcopy(good); change(doc)
    refused = not v.is_valid(doc)
    print(('refused  ' if refused else 'ACCEPTED ') + why)
    bad += 0 if refused else 1

broken('a web tool without an address', lambda d: d['tools'][0].pop('url'))
broken('an address that is not https', lambda d: d['tools'][0].__setitem__('url', 'http://example.com/'))
broken('a program with an address', lambda d: d['tools'][1].__setitem__('url', 'https://example.com/'))
broken('a program that asks for the Toolbox folder', lambda d: d['tools'][1].__setitem__('toolbox_folder', True))
broken('a web tool with a download', lambda d: d['tools'][0].__setitem__('download', 'https://example.com/'))
broken('a colour in lower case or short', lambda d: d['look']['colours'].__setitem__('accent', '#4a2'))
broken('a file in a folder', lambda d: d['look'].__setitem__('mark', '../ft.svg'))
broken('a tool id with capitals', lambda d: d['tools'][0].__setitem__('id', 'nl.Fresing.house'))
broken('a field nobody knows', lambda d: d.__setitem__('theme', 'dark'))
broken('another version', lambda d: d.__setitem__('version', 2))
broken('no tools', lambda d: d.__setitem__('tools', []))
sys.exit(1 if bad else 0)
