---
title: Longest Repeating Character Replacement
group: 7
level: Medium
link: https://leetcode.com/problems/longest-repeating-character-replacement/
---

You’re given a string of capital letters and a number `k`. You may change up to `k` letters to any other letter. What’s the longest stretch of one repeated letter you can produce?

```text
"ABAB",    k = 2  →  4
"AABABBA", k = 1  →  4    (change the B in "AABA")
```

## Understand the problem

*What is the unknown?* The length of a stretch of neighbouring letters. We don’t have to say which letters we’d change.

*What is the condition?* After at most k changes, the stretch is all one letter.

> Take the stretch “AABA”. How many changes does it need? How did you decide which letter to change to?

One. You kept the A’s, since there were more of them. Nobody would change three A’s to match one B.

So here’s a way to restate the condition with no mention of changing anything: *in the stretch, the letters that aren’t the most common one number at most k.* In symbols, length − (count of the commonest) ≤ k.

## Devise a plan

*Do you know a related problem?* The longest stretch of neighbours that obeys a rule. That’s the caterpillar from Longest Substring Without Repeating Characters.

Check that it applies. If a stretch obeys the rule, does a shorter one inside it? Yes, removing letters can’t create more odd ones out. And stretching can break the rule. So let the front eat, and when the rule breaks, pull in the back.

Inside the belly we need a count of each letter. Whenever the front moves, one count goes up. Whenever the back moves, one goes down. The commonest is the largest count, and there are only 26 to look at.

> The front swallows a letter and the rule breaks by one. How far does the back have to move?

It may be more than one step, if the letter you lose is the common one. A `while` handles it without you having to think.

## Carry it out

```python
from collections import defaultdict

def character_replacement(s, k):
    count = defaultdict(int)
    back = 0
    best = 0
    for front, ch in enumerate(s):
        count[ch] += 1
        while (front - back + 1) - max(count.values()) > k:
            count[s[back]] -= 1
            back += 1
        best = max(best, front - back + 1)
    return best
```

The `while` line is the restated condition, nearly word for word. When a condition is hard to code, the trouble is usually in how you’ve stated it. Ours began as a story about changing letters and ended up as one subtraction.

## Look back

`"ABAB"` with k = 2: the stretch grows to all four, 4 − 2 = 2, which is allowed. The answer is 4. With k = 0, you simply get the longest run that’s already there.

Each end moves at most n times. Every check looks at up to 26 counts, so it’s O(26n), which is O(n). Constant space.

*Can it be sharper?* There’s a well-known shortcut that never recalculates the commonest count when the back moves, and only ever lets it grow. It works because we only care about beating our best so far, and beating it requires a higher count than ever before. It turns 26n into n. It’s also harder to defend under pressure, so write the clear one and mention the other.

What you practised here is Pólya’s *could you restate the problem?* Try it whenever the rule is told as a story about actions. Look for the fact that has to be true when the story ends.

**What people call it:** sliding window with letter counts.
