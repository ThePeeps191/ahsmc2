# AHSMC Round 2 Practice

**Live site: https://thepeeps191.github.io/ahsmc2/**

A practice site for Round 2 (Part II) of the Alberta High School Mathematics Competition: every Round 2 problem in the [official archive](https://www.ualberta.ca/en/mathematical-and-statistical-sciences/outreach/alberta-high-school-math-competition/past-questions-solutions.html), with progress tracking and timed mock papers.

- **Browse** all problems, filtered by topic, problem number, year and your status, with text search.
- **Problem pages** with the statement (KaTeX), diagrams, self-marking (solved, partial, not solved), stars, notes and a practice timer.
- **Papers**: read any year's paper as it was set, print it, or write it as a timed mock.
- **Mock Round 2**: a real paper or a mixed one (problem 1 from one year, problem 2 from another...), 3 hours, 90 minutes or untimed, then mark yourself.
- **Progress**: every problem at a glance, by topic, by problem number, activity calendar, streak, mock history, backup and restore.
- **Sync across devices** with no account: progress is kept in a secret gist in your own GitHub account ([gist-sync](https://github.com/ThePeeps191/gist-sync-skill)).

## Problems

All 100 problems from the 20 Round 2 papers in the archive, 2006/07 to 2025/26. The archive's links for 2007/08 to 2012/13 and 2014/15 point to an old University of Alberta server (`math.ualberta.ca/~ahsmc`) that no longer responds, so those seven papers were copied from the Internet Archive's saved copies of the same official PDFs.

All problems are in [`data/problems.js`](data/problems.js), one entry per paper. Problem text uses `$...$` and `$$...$$` for math, a blank line between paragraphs, and lines starting `(a)`, `(b)`, ... for parts. Diagrams are in [`img/`](img).

Small notes on the copies:

- 2013/14 #1: the question sheet prints "E = B"; the official solutions read "E ≠ B", which is used here.
- 2013/14 #5: the diagram the problem refers to is only in the official solutions PDF, and is taken from there.
- 2008/09 #3, 2010/11 #1 and 2021/22 #5: the diagrams are redrawn as SVG from the papers. The other diagrams are images taken from the papers.
- Topic tags are this site's own.

### Adding solutions

Add a `solution` field to a problem, in the same format as `text`. The problem page then shows it in a collapsible "Show the solution" box:

```js
{ topic: 'N', text: String.raw`...`, solution: String.raw`Let $n=\dots$ ...` },
```

## Syncing progress

1. Open **Progress → Sync across devices** and click **Make a token on GitHub**. The form is filled in; it only needs the **Gists** permission.
2. Generate the token, paste it into the site and press **Connect**. On the first device choose **Yes, start syncing from here**.
3. On each other device, open the site and connect with the same token (or a new one).

The token stays in your browser. A secret gist is unlisted, not private: anyone with its exact link can read it. On a shared computer use **Disconnect and erase this computer** when you're done. Sites on `thepeeps191.github.io` share the token, so once one is connected the others offer a one-click "Turn on sync".

What syncs: marks, stars, notes, practice time, daily activity and mock results. Practice time adds up across devices; everything else merges item by item. The theme and a mock in progress stay on the device.

## Development

Plain HTML, CSS and JavaScript, no build step. Serve the folder (`python3 -m http.server`) and open `index.html`.

```
pip install playwright
python3 tests/test_sync.py   # two simulated computers against a stand-in for GitHub, about 3 minutes
```
