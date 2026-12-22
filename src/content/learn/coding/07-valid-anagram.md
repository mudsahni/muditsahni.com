---
title: Valid Anagram
group: 2
level: Easy
link: https://leetcode.com/problems/valid-anagram/
---

Given two strings of lowercase letters, decide whether one is a rearrangement of the other, using every letter exactly as many times as it appears.

```text
"listen", "silent"  →  True
"rat", "car"        →  False
"aab", "abb"        →  False
```

## Understand the problem

*What is given?* Two words. *What’s wanted?* Yes or no.

*What is the condition?* Same letters, same number of each, and order doesn’t matter at all. The third example is there to catch anyone who only checks which letters turn up. Both words use `a` and `b`. The amounts are wrong.

> Imagine the letters are Scrabble tiles. How would you convince a suspicious friend that two piles of tiles are the same?

If the lengths differ, you can say no immediately and go to lunch.

## Devise a plan

There are two ways to win the argument with your friend.

You could line both piles up in alphabetical order and compare them side by side. `listen` and `silent` both become `eilnst`. *Introduce some auxiliary element*, Pólya says, and here it’s a standard form: sort both, and any two anagrams become the same word. It’s one line of code, and it costs whatever sorting costs, O(n log n).

Or you could count. Three e’s here, three e’s there. Order never mattered, so putting things in order was work nobody asked for. Counting skips it.

> Could you do it with a single set of counts and not two?

You could. Count up through the first word and down through the second, and look for anything that goes below zero.

## Carry it out

```python
def is_anagram(s, t):
    if len(s) != len(t):
        return False
    count = {}
    for ch in s:
        count[ch] = count.get(ch, 0) + 1
    for ch in t:
        if count.get(ch, 0) == 0:
            return False
        count[ch] -= 1
    return True
```

*Why is it enough to return True at the end without checking for leftovers?* Because the lengths match. If `t` has never asked for a tile we didn’t have, and it has used exactly as many tiles as there were, the bag must be empty. The length check at the top is doing more than saving time. Take it away and `"ab"` against `"a"` would pass.

In real life you’d write `Counter(s) == Counter(t)` and move on. In an interview, write that, then offer to show what’s underneath.

## Look back

Check `"aab"` and `"abb"`. The bag holds two a’s and one b. We take an a, take a b, then want another b. None left. False.

O(n) time. The space is one slot per different letter, and there are 26, so it’s constant.

*What if the words could contain any character on earth?* The dictionary version doesn’t blink. A version using an array of 26 numbers would need rethinking, and this is a favourite follow-up.

Keep both ideas. The sorted word and the letter counts are two ways of giving a word a fingerprint that ignores order. Here you compared two of them. It’s worth wondering what you could do with a whole crowd.

**What people call it:** frequency counting.
