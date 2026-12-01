import os

pages_dir = 'd:/FoodBridgeAI/client/src/pages'
for root, dirs, files in os.walk(pages_dir):
    for f in files:
        if f.endswith('.tsx'):
            p = os.path.join(root, f)
            with open(p, 'r', encoding='utf-8') as fp:
                content = fp.read()
            if 'React.' in content and 'import React' not in content:
                content = "import React from 'react';\n" + content
                with open(p, 'w', encoding='utf-8') as fp:
                    fp.write(content)
                print('Fixed React import in:', f)

components_dir = 'd:/FoodBridgeAI/client/src/components'
for root, dirs, files in os.walk(components_dir):
    for f in files:
        if f.endswith('.tsx'):
            p = os.path.join(root, f)
            with open(p, 'r', encoding='utf-8') as fp:
                content = fp.read()
            if 'React.' in content and 'import React' not in content:
                content = "import React from 'react';\n" + content
                with open(p, 'w', encoding='utf-8') as fp:
                    fp.write(content)
                print('Fixed React import in component:', f)

print('Import check completed.')
