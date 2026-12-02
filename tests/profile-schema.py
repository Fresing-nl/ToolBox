# Checks profiles against app/window/profiles/profile.schema.json with Python's jsonschema (task 0014), for
# tests/profile.test.js: reads a JSON list of documents on stdin, prints a JSON list of true (valid) / false.
# JSON Schema's patterns are JavaScript's: Python's `$` also matches before a final line break, so a pattern that ends
# in `$` must not let a text ending in a line break through (toolbox-format/CLAUDE.md, "Things learned").
import json
import pathlib
import re
import sys

import jsonschema
from jsonschema import validators

SCHEMA = pathlib.Path(__file__).resolve().parent.parent / 'app' / 'window' / 'profiles' / 'profile.schema.json'
schema = json.loads(SCHEMA.read_text(encoding='utf-8'))
jsonschema.Draft202012Validator.check_schema(schema)

def pattern(validator, patrn, instance, schema):
    if not validator.is_type(instance, 'string'):
        return
    if not re.search(patrn, instance) or (patrn.endswith('$') and instance.endswith('\n')):
        yield jsonschema.ValidationError(f'{instance!r} does not match {patrn!r}')


Strict = validators.extend(jsonschema.Draft202012Validator, {'pattern': pattern})
v = Strict(schema)
docs = json.loads(sys.stdin.buffer.read().decode('utf-8'))
print(json.dumps([v.is_valid(d) for d in docs]))
