---
title: Word Break
group: 7
level: Medium
link: https://leetcode.com/problems/word-break/
---

You’re given a string with no spaces and a list of words. Can the string be cut into pieces so that every piece is on the list? You can use a word as often as you like.

```text
"leetcode",      ["leet", "code"]                       →  True
"applepenapple", ["apple", "pen"]                       →  True
"catsandog",     ["cats", "dog", "sand", "and", "cat"]  →  False
```

## Understand the problem

*What is the condition?* The pieces must cover the entire string. No gaps, no overlaps, no letters left over.

*What’s wanted?* Yes or no, and not the cuts.

> Do “catsandog” by hand. Where do you get stuck, and what do you do then?

`cats`, `and`, then `og`. Stuck. Go back: `cat`, `sand`, `og`. Stuck again, at the same place, with the same two letters. You didn’t need to think about `og` a second time. You knew.

## Devise a plan

The longest-word-first habit fails here for the same reason that the biggest coin failed in Coin Change. Cutting off `cats` may be a mistake that you only discover later.

So ask the last-move question again. If the string can be cut properly, there’s a *last word*. Remove it, and what comes before can be cut properly as well.

Now think of the gaps between letters as places where you could stand. Place 0 is before the first letter. A place is *reachable* if the letters before it can be cut into words. Place 0 is reachable, since there’s nothing to cut. Any other place is reachable if there’s an earlier reachable place, and the letters between the two spell a word.

It’s a river again. Reachable places are stones, words are jumps, and the question is whether you can stand on the far bank.

> For “catsandog”, which places are reachable?

0, 3 (cat), 4 (cats), 7 (cat+sand or cats+and). From 7 no word takes you to 9. False.

## Carry it out

```python
def word_break(s, words):
    words = set(words)
    longest = max(map(len, words), default=0)
    reachable = [True] + [False] * len(s)
    for end in range(1, len(s) + 1):
        for start in range(max(0, end - longest), end):
            if reachable[start] and s[start:end] in words:
                reachable[end] = True
                break
    return reachable[len(s)]
```

The set makes “is this on the list?” quick. `longest` stops us from trying jumps no word could make.

We ask `reachable[start]` first, because it’s just a glance, while slicing the string costs something.

By the time we get to a place, all the earlier ones have been settled, so nothing is ever revisited. That’s how `og` gets considered only once.

## Look back

`"applepenapple"`: 0, 5, 8, 13. The end is 13. True, and `apple` was used twice without any bother.

For a string of length n and longest word L: n places, up to L jumps each, each slice up to L letters. O(n · L²) time, O(n) space.

*What if they want all the possible sentences?* Then yes-or-no per place isn’t enough, and there may be exponentially many answers. Walk them with backtracking, but keep the reachable table, so you never go down a road that leads to `og`.

Compare the three you’ve now seen. Climbing Stairs added up its earlier answers. Coin Change took the smallest. This one asks whether any of them is True. The plan never changed. Only the way of combining did.

**What people call it:** dynamic programming, one-dimensional.
