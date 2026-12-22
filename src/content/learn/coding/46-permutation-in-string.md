---
title: Permutation in String
group: 8
level: Medium
link: https://leetcode.com/problems/permutation-in-string/
---

Given two lowercase strings, decide whether the second contains some rearrangement of the first as an unbroken stretch.

```text
"ab", "eidbaooo"  →  True    ("ba")
"ab", "eidboaoo"  →  False
```

## Understand the problem

*What’s the condition?* A stretch of neighbours in the second string, using exactly the letters of the first, in any order. In the second example there’s a `b` and an `a`, with an `o` between them, so no.

> How long is the stretch you’re looking for?

The same length as the first string, always. That’s a gift. In the caterpillar problems the stretch grew and shrank. Here it’s fixed.

If the first string has ten letters, it has 3.6 million rearrangements. You won’t be listing them.

## Devise a plan

*Do you know a related problem?* Valid Anagram. Two words are rearrangements when their letter counts agree. So slide a frame of the right width along the second string, and at each position ask whether what’s inside is an anagram of the first.

Counting afresh at every position costs a full count each time. But look at what changes when you slide the frame by one.

> The frame moves one step to the right. How many letters are different?

One comes in, one goes out. Everything in between stays the same. So update two counts and keep the rest.

## Carry it out

```python
from collections import Counter

def check_inclusion(s1, s2):
    width = len(s1)
    if width > len(s2):
        return False
    wanted = Counter(s1)
    inside = Counter(s2[:width])
    if inside == wanted:
        return True
    for i in range(width, len(s2)):
        inside[s2[i]] += 1
        inside[s2[i - width]] -= 1
        if inside == wanted:
            return True
    return False
```

When letter `i` comes in on the right, letter `i - width` drops off on the left. Try it with width 2 and i = 2: letters 1 and 2 are now in the frame, and 0 has gone. Yes.

Counts can fall to zero and stay in the counter. In recent versions of Python, `Counter` treats a zero and a missing entry as equal. With plain dictionaries you’d have to delete the zeros, or `{"a": 0, "b": 1}` won’t match `{"b": 1}`.

## Look back

First string longer than the second: False straight away. Equal lengths: one check and done.

Each slide compares at most 26 counts: O(26 · n), so O(n). Constant space.

*Can you avoid comparing 26 counts each time?* Keep a number: how many of the 26 letters currently have the right count. A slide affects two letters, so adjust that number and check whether it’s 26. It’s faster by a constant, with more ways to go wrong. Offer it if you’re asked to go further.

*Can you use the result?* Almost unchanged, it finds *all* the positions where an anagram begins. Collect the starts and don’t stop at the first.

If you ever find yourself recounting everything after a small move, stop and ask what actually moved.

**What people call it:** fixed-size sliding window.
