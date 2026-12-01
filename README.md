# Reasoning Under Edit

An AI mathematical reasoning benchmark built around eight paired problem templates. Four edits change the expected answer, and four preserve it. The seed changes the numeric instances deterministically.

Serve locally with `python -m http.server 8000 --directory public`. Open the page, copy the generated prompt into an AI model, and paste its JSON reply. The browser scores exact rational equality and exports the run as JSON. No API key or server is needed. The built-in shortcut run is computed from documented heuristic answers.

The suite is small by design. Pair accuracy and original-only failures are descriptive metrics for these templates, and the tool evaluates final answers. The exported seed and suite version identify the question set.
