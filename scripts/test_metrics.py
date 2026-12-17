import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import metrics

TESTDATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "testdata")


class MetricsTest(unittest.TestCase):
    def setUp(self):
        self.runs = metrics.read_logs(TESTDATA)

    def test_reads_and_orders_runs(self):
        order = [(r["issue"], r["time"]) for r in self.runs]
        self.assertEqual(order, [(5, 1000), (5, 2000), (7, 1500)])

    def test_run_fields(self):
        first = self.runs[0]
        self.assertEqual(first["status"], "question")
        self.assertAlmostEqual(first["cost"], 0.5)
        self.assertEqual(first["turns"], 10)
        self.assertAlmostEqual(first["duration"], 60.0)
        self.assertEqual(first["denied"], 1)
        self.assertEqual(self.runs[1]["status"], "done")
        self.assertEqual(self.runs[2]["denied"], 2)

    def test_first_run_share(self):
        # issue 5 first run was a question, issue 7 first run was done
        self.assertEqual(metrics.first_run_share(self.runs), (1, 2))

    def test_report(self):
        lines = metrics.format_report(self.runs)
        self.assertEqual(len(lines), 5)
        self.assertEqual(
            lines[0],
            "issue 5  question  cost $0.50  turns 10  duration 60.0s  denied 1",
        )
        self.assertEqual(
            lines[3],
            "TOTAL  runs 3  cost $1.00  turns 20  duration 120.0s  denied 3",
        )
        self.assertEqual(lines[4], "Done on first run: 1 of 2 issues (50%)")


if __name__ == "__main__":
    unittest.main()
