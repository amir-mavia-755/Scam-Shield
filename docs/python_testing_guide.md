# ScamShield — Beginner Guide to Python & `unittest` (Member 4)

**Prepared for:** Kajal Kumari (Member 4)  
**Goal:** Understand every Python concept and automated test command used in ScamShield from scratch.

---

## Part 1: Python Fundamentals

### 1. What is Python?
Python is a beginner-friendly, readable programming language used to build ScamShield's backend web server (`Flask`), scam-detection rules, and automated tests.

### 2. Variables
A variable is a named box that stores a value in memory.
```python
message = "Please share your OTP"
risk_score = 30
```

### 3. Data Types
Common Python data types used in ScamShield:
- **String (`str`):** Text inside quotes, e.g. `"High"`, `"https://example.com"`.
- **Integer (`int`):** Whole numbers, e.g. `0`, `30`, `100`.
- **Boolean (`bool`):** `True` or `False` (used in `{"success": True}`).
- **List (`list`):** Ordered items inside `[ ]`, e.g. `["urgent", "otp"]`.
- **Dictionary (`dict`):** Key–value pairs inside `{ }`, e.g. `{"risk_score": 30, "risk_level": "Medium"}`.

### 4. Strings
Text values have helpful built-in methods:
- `.lower()` converts text to lowercase (`"OTP".lower()` -> `"otp"`).
- `.strip()` removes spaces/newlines at the start and end (`"  hi  ".strip()` -> `"hi"`).

### 5. Lists
Lists store multiple indicators or URLs:
```python
urls = ["https://example.com", "http://192.0.2.10/login"]
print(len(urls))  # 2
```

### 6. Dictionaries
ScamShield functions return dictionaries so every field has a clear name:
```python
result = {"risk_score": 50, "risk_level": "High"}
print(result["risk_level"])  # "High"
```

### 7. `if-else` Statements
Make decisions based on conditions (just like `app/risk_scorer.py`):
```python
if risk_score >= 50:
    level = "High"
elif risk_score >= 25:
    level = "Medium"
else:
    level = "Low"
```

### 8. Loops (`for`)
Repeat an action for each item in a list or test dataset:
```python
for url in urls:
    print("Checking:", url)
```

### 9. Functions (`def`)
Reusable blocks of code that accept inputs and `return` an output:
```python
def add_numbers(a, b):
    return a + b
```
In ScamShield, `analyze_message(message)` and `analyze_url(url)` are functions.

### 10. `import` Statements
Bring code from another Python file or built-in library into your file:
```python
import unittest
from app.detector import analyze_message
```

### 11. Exception Handling (`try / except` and `raise`)
Errors in Python are called **exceptions** (for example, `ValueError` for an empty URL or `TypeError` if a number is passed instead of a string).
```python
try:
    result = analyze_url("")
except ValueError as err:
    print("Caught error:", err)
```

### 12. Writing and Running Python Files
1. Open the file in VS Code (e.g., `tests/test_detector.py`).
2. Save it with **Ctrl + S**.
3. Open VS Code Terminal (**Ctrl + `**).
4. Run Python using the project virtual environment:
   ```powershell
   .\.venv\Scripts\python.exe -m unittest discover -s tests -v
   ```

---

## Part 2: Automated Testing with `unittest`

### What is Automated Testing?
Instead of manually typing 50 test messages into the browser after every code change, automated testing runs a Python script that checks all functions and endpoints in milliseconds.

### Key Terms
- **`unittest`:** Python's built-in testing framework (no extra install required).
- **Test Case (`class TestMessageDetector(unittest.TestCase)`):** A class grouping related tests.
- **Test Method (`def test_normal_message(self):`):** Any method starting with `test_` inside a `TestCase` class. `unittest` runs these automatically.
- **Assertion:** A check verifying that the actual result matches the expected result:
  - `self.assertEqual(a, b)` -> fails if `a != b`
  - `self.assertIn(item, container)` -> fails if `item` is missing
  - `self.assertTrue(expr)` / `self.assertFalse(expr)`
  - `with self.assertRaises(ValueError):` -> verifies the function properly raises `ValueError` on bad input.

### How to Run All Tests
From the project root (`Scam-Shield-main`):
```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```
- `-m unittest`: Run Python's `unittest` module.
- `discover -s tests`: Automatically find every `test_*.py` file inside the `tests` folder.
- `-v`: Verbose mode (prints each test name and `ok` / `FAIL` / `ERROR`).

### Reading Test Output
- **`ok`**: The test assertion passed.
- **`FAIL`**: The code ran, but returned a different value than `assertEqual` expected (a logic mismatch).
- **`ERROR`**: Python crashed with an unexpected exception (e.g., typo, `ImportError`, `KeyError`).
- **Summary (`Ran 75 tests in 0.088s` / `OK`):** Confirms every discovered test passed cleanly.
