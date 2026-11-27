import os
import re

patterns = [
    # Look for files with both nth 5 and nth 4 in sequence or 4 items
]

for root, dirs, files in os.walk('src'):
    for file in files:
        if file.endswith('.tsx'):
            path = os.path.join(root, file)
            with open(path) as f:
                content = f.read()
            # Let's count occurrences of various things
