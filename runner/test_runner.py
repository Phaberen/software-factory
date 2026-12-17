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


if __name__ == "__main__":
    unittest.main()
