---
title: Longest Substring Without Repeating Characters
group: 4
level: Medium
link: https://leetcode.com/problems/longest-substring-without-repeating-characters/
---

Given a string, find the length of the longest stretch of neighbouring characters in which no character appears twice.

```text
"abcabcbb"  →  3    ("abc")
"bbbbb"     →  1    ("b")
"pwwkew"    →  3    ("wke")
```

## Understand the problem

*What is the condition?* The characters must sit next to each other in the original. In the last example `pwke` uses four different letters, but you can’t get it without skipping one, so it doesn’t count.

*What’s wanted?* A length.

> For “abcabcbb”, start at the first letter and read until something repeats. Then start at the second letter and do it again. How much of that second reading did you already know?

Nearly all of it. If `abc` has no repeats, neither does `bc`. You didn’t need to read it again.

## Devise a plan

Trying every start and reading forwards until a clash is a decent first plan. O(n²) in the worst case. The waste you’ve just noticed tells us how to do better.

Picture a caterpillar walking along the string. Its front end moves forward one letter at a time, eating. As long as everything in its belly is different, it stretches. When the front swallows a letter that’s already inside, the caterpillar has a stomach ache, and the only cure is to pull its back end forward until the earlier copy is out.

Then it goes on. Neither end ever moves backwards.

> The front has reached the second “w” in “pwwkew”. Where must the back end go?

Just past the first `w`. The `p` leaves as well, though it did nothing wrong. It was on the wrong side.

## Carry it out

```python
def length_of_longest_substring(s):
    inside = set()
    back = 0
    best = 0
    for front, ch in enumerate(s):
        while ch in inside:
            inside.remove(s[back])
            back += 1
        inside.add(ch)
        best = max(best, front - back + 1)
    return best
```

After the `while`, one sentence is always true: *the stretch from `back` to `front` has no repeats, and starting any earlier would have one.* So for each front we’ve found the best back, and we take the largest over all fronts.

The `+ 1` is because both ends count. From position 2 to position 4 is three letters.

## Look back

An empty string never enters the loop and gives 0.

A loop inside a loop looks like O(n²). Count the caterpillar’s steps and it isn’t. The front moves n times in total. The back can’t pass the front, so it also moves at most n times in total, over the entire run. That’s 2n steps, O(n). This is worth being able to explain, because you’ll be asked.

*Could you save the back end some walking?* Remember the last position of each letter and jump straight past it:

```python
def length_of_longest_substring_jumping(s):
    last = {}
    back = best = 0
    for front, ch in enumerate(s):
        if last.get(ch, -1) >= back:
            back = last[ch] + 1
        last[ch] = front
        best = max(best, front - back + 1)
    return best
```

The `>= back` matters. In `"abba"`, by the time you reach the last `a`, the first one has already been left behind, and you don’t want to jump backwards to it.

The caterpillar works whenever two things hold: stretching can only make trouble, and shrinking can only cure it. Before using it on a new problem, check that both are true.

**What people call it:** sliding window.
