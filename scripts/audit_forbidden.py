import os
import re
import sys

# Directory to scan
ROOT_DIR = r"D:\FoodBridgeAI"

# Directories/files to ignore
IGNORE_DIRS = {".git", "node_modules", "dist", ".vite", "coverage"}
IGNORE_EXTS = {".png", ".jpg", ".jpeg", ".ico", ".svg", ".woff", ".woff2", ".ttf"}

# Emoji regex pattern
# Matches most common emoji ranges
EMOJI_PATTERN = re.compile(
    r"[\U00010000-\U0010ffff]|"
    r"[\u2600-\u26ff]|"
    r"[\u2700-\u27bf]|"
    r"[\u2300-\u23ff]|"
    r"[\u2b50-\u2b55]|"
    r"[\u203c\u2049\u2139\u2194-\u21aa\u2934\u2935\u3030\u303d\u3297\u3299]"
)

DASH_PATTERN = re.compile(r"[\u2013\u2014]") # en-dash and em-dash

FORBIDDEN_WORDS = [
    r"\bcompost\b",
    r"\bfertilizer\b",
    r"\bbiogas\b",
    r"\borganic waste\b",
    r"\bfarmer\b",
    r"\bdemand forecasting\b",
    r"GOOGLE_MAPS_API_KEY",
    r"\bpurple\b",
    r"\bviolet\b",
    r"\bindigo\b",
    r"backdrop-blur",
    r"Made with",
    r"Antigravity",
    r"Lorem ipsum",
]

compiled_words = [(w, re.compile(w, re.IGNORECASE)) for w in FORBIDDEN_WORDS]

issues = []

for root, dirs, files in os.walk(ROOT_DIR):
    dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]
    for file in files:
        ext = os.path.splitext(file)[1].lower()
        if ext in IGNORE_EXTS:
            continue
        filepath = os.path.join(root, file)
        
        # Don't check the audit script itself
        if "audit_forbidden.py" in filepath:
            continue

        try:
            with open(filepath, "r", encoding="utf-8") as f:
                lines = f.readlines()
        except Exception:
            continue

        for idx, line in enumerate(lines, 1):
            # Check emojis
            for m in EMOJI_PATTERN.finditer(line):
                issues.append(f"[EMOJI] {filepath}:{idx} found '{m.group(0)}'")
            # Check dashes
            for m in DASH_PATTERN.finditer(line):
                dash_name = "em-dash" if m.group(0) == "\u2014" else "en-dash"
                issues.append(f"[{dash_name.upper()}] {filepath}:{idx} found '{m.group(0)}'")
            # Check forbidden words
            for word_str, reg in compiled_words:
                if reg.search(line):
                    # Check if line is inside an explanation saying "OUT: compost, ..." in a spec comment
                    # Even so, let's report it
                    issues.append(f"[FORBIDDEN_WORD: {word_str}] {filepath}:{idx}: {line.strip()[:100]}")

print(f"Total issues found: {len(issues)}")
for issue in issues[:50]:
    print(issue)

if len(issues) > 50:
    print(f"... and {len(issues) - 50} more.")
