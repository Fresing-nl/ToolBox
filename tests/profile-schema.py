# Checks profiles against app/window/profiles/profile.schema.json with Python's jsonschema (task 0014), for
# tests/profile.test.js: reads a JSON list of documents on stdin, prints a JSON list of true (valid) / false.
import json
import pathlib
import sys

import jsonschema

SCHEMA = pathlib.Path(__file__).resolve().parent.parent / 'app' / 'window' / 'profiles' / 'profile.schema.json'
schema = json.loads(SCHEMA.read_text(encoding='utf-8'))
jsonschema.Draft202012Validator.check_schema(schema)
v = jsonschema.Draft202012Validator(schema)
docs = json.loads(sys.stdin.buffer.read().decode('utf-8'))
print(json.dumps([v.is_valid(d) for d in docs]))
