---
title: Minimum Window Substring
group: 10
level: Hard
link: https://leetcode.com/problems/minimum-window-substring/
---

Given two strings `s` and `t`, find the shortest stretch of `s` that contains every character of `t`, including repeats. If there isn’t one, return an empty string.

```text
s = "ADOBECODEBANC", t = "ABC"  →  "BANC"
s = "a", t = "aa"               →  ""
```

## Understand the problem

*What is the condition?* The stretch has at least as many of each letter as `t` does. Extra letters are allowed and so is any order. The second example is there to say that repeats count: one `a` won’t cover two.

*What’s wanted?* The stretch itself, the shortest.

> In “ADOBECODEBANC”, find the first stretch from the left that contains A, B and C. Then find a shorter one. How did you move your two fingers?

“ADOBEC” is first. From there you probably gave up the A at the front, and had to run on to find another.

## Devise a plan

*Have you seen it before?* The caterpillar has been here twice. In those problems, stretching caused trouble and shrinking cured it. You wanted the longest that was still legal.

Here it’s the opposite. Stretching helps and shrinking hurts, and you want the shortest that’s still legal. So the rhythm flips.

- Eat with the front until you’ve got everything.
- Now, while you still have everything, pull in the back. Each time, write down the length if it’s a record.
- The moment you lose something you need, go back to eating.

> How do you know that you have everything, without comparing two sets of counts at each step?

Think of a shopping list. `t` is the list: one A, one B, one C, so three items missing. When you pick up something you still need, there’s one fewer missing. When you pick up a fourth tin of tomatoes, nothing changes, although you should remember that you have a spare. When you drop a spare, nothing changes either. When you drop something you needed, one more is missing.

One number, *missing*. When it’s zero, you have it all.

## Carry it out

```python
from collections import Counter

def min_window(s, t):
    need = Counter(t)
    missing = len(t)
    best = ""
    back = 0
    for front, ch in enumerate(s):
        if need[ch] > 0:
            missing -= 1
        need[ch] -= 1
        while missing == 0:
            if not best or front - back + 1 < len(best):
                best = s[back:front + 1]
            need[s[back]] += 1
            if need[s[back]] > 0:
                missing += 1
            back += 1
    return best
```

`need` can go below zero, and that’s how it keeps track of spares. `need["O"]` at −2 means two O’s that nobody asked for. Letters not in `t` start at 0, go negative, come back to 0, and never touch `missing`.

The two halves mirror each other. Coming in: check whether it’s needed, *then* subtract. Going out: add, *then* check whether it’s now needed. If you get one of the orders wrong, spares and needs get mixed up.

## Look back

`"a"` and `"aa"`: `missing` goes from 2 to 1 and never reaches 0. We return an empty string. When s and t are equal, you get all of s.

Each end moves at most len(s) times. O(|s| + |t|) for the walking. Slicing out a new best costs a little extra each time we break the record. If you want to be strict, store the two positions and slice once at the end.

*How do you choose the rhythm next time?* Ask whether you want the longest or the shortest.

- Longest legal stretch: shrink *until* it’s legal, then measure.
- Shortest legal stretch: shrink *while* it’s legal, measuring as you go.

Say which of the two you’re doing before you write the inner loop. It’s the easiest thing in the world to mix up.

**What people call it:** sliding window with a count of what’s missing.
