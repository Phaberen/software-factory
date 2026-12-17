import json
import unittest

import runner

SAMPLE = json.dumps({
    "result": "STATUS: DONE",
    "permission_denials": [
        {"tool_name": "Bash", "tool_use_id": "1", "tool_input": {"command": "python -m unittest"}},
        {"tool_name": "Bash", "tool_use_id": "2", "tool_input": {"command": "pip install x"}},
        {"tool_name": "Bash", "tool_use_id": "3", "tool_input": {"command": "rm -rf build"}},
        {"tool_name": "Bash", "tool_use_id": "4", "tool_input": {"command": "cat a | head"}},
        {"tool_name": "Bash", "tool_use_id": "5", "tool_input": {"command": "make"}},
        {"tool_name": "Bash", "tool_use_id": "6", "tool_input": {"command": "sixth"}},
    ],
})


class DeniedCommandsTest(unittest.TestCase):
    def test_counts_and_lists_first_denied_in_order(self):
        denied = runner.summarize_denials(json.loads(SAMPLE))
        self.assertEqual(denied["count"], 6)
        self.assertEqual(denied["first"], ["python -m unittest", "pip install x", "rm -rf build",
                                           "cat a | head", "make"])

    def test_no_denials(self):
        self.assertEqual(runner.summarize_denials({"result": "ok"}), {"count": 0, "first": []})


class PythonTestSelectionTest(unittest.TestCase):
    def test_runner_change_runs_runner_tests(self):
        self.assertEqual(runner.python_test_dirs(["runner/runner.py"]), ["runner"])

    def test_scripts_change_runs_scripts_tests(self):
        self.assertEqual(runner.python_test_dirs(["scripts/x/y.py"]), ["scripts"])

    def test_both_folders_in_fixed_order(self):
        self.assertEqual(runner.python_test_dirs(["scripts/a.py", "runner/b.py"]), ["runner", "scripts"])

    def test_other_folders_run_nothing(self):
        self.assertEqual(runner.python_test_dirs(["wordgame/src/a.js", "runnerx/a.py", "README.md"]), [])

    def test_folder_name_must_be_a_path_prefix(self):
        self.assertEqual(runner.python_test_dirs(["scripts.md", "myrunner/a.py"]), [])


class MergeTestsTest(unittest.TestCase):
    def test_no_python_results_keeps_npm(self):
        npm = {"passed": True, "output": "ok"}
        self.assertIs(runner.merge_tests(npm, []), npm)
        self.assertIsNone(runner.merge_tests(None, []))

    def test_python_failure_fails_the_check(self):
        py = [{"dir": "runner", "passed": False, "timed_out": False, "output": "boom"}]
        merged = runner.merge_tests({"passed": True, "output": "ok"}, py)
        self.assertFalse(merged["passed"])
        self.assertIn("FAILED", merged["output"])
        self.assertIn("boom", merged["output"])

    def test_timeout_is_shown(self):
        py = [{"dir": "scripts", "passed": False, "timed_out": True, "output": "Timed out"}]
        merged = runner.merge_tests(None, py)
        self.assertFalse(merged["passed"])
        self.assertIn("TIMEOUT", merged["output"])

    def test_npm_failure_still_fails_with_python_passing(self):
        py = [{"dir": "runner", "passed": True, "timed_out": False, "output": "OK"}]
        merged = runner.merge_tests({"passed": False, "output": "npm bad"}, py)
        self.assertFalse(merged["passed"])

    def test_all_pass(self):
        py = [{"dir": "runner", "passed": True, "timed_out": False, "output": "OK"}]
        self.assertTrue(runner.merge_tests({"passed": True, "output": "ok"}, py)["passed"])


if __name__ == "__main__":
    unittest.main()
