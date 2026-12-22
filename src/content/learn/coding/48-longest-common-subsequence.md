---
title: Longest Common Subsequence
group: 8
level: Medium
link: https://leetcode.com/problems/longest-common-subsequence/
---

Given two strings, find the length of the longest sequence of characters that appears in both, in the same order but not necessarily next to each other. If they have nothing in common, the answer is 0.

```text
"abcde", "ace"  →  3    ("ace")
"abc", "def"    →  0
```

## Understand the problem

*What is a subsequence?* Cross out as many letters as you like and keep the rest in order. We’re crossing letters out of both strings until they’re the same, and we want to cross out as few as possible.

> Do it by hand for “bsbinm” and “jmjkbkjkv”. Then for “ezupkr” and “ubmrapg”. What was hard about it?

The answers are 1 and 2. And it’s hard to be *sure*. Your eyes find something, and you can’t tell whether there’s better. That unease is a good reason to want a method.

## Devise a plan

*Look at the last letters.* We’ve been asking about the last step since Climbing Stairs, so let’s ask it here, with two strings.

**If they’re the same**, match them. There’s nothing to lose. If the best solution didn’t use both, you could swap one of its matches for this one and be no worse off. So it’s one plus the answer for both strings without their last letters.

**If they’re different**, they can’t both be the final match. At least one is useless. We don’t know which, so try both: drop the last letter of the first string, or drop the last of the second, and take the better result.

Each case points to the same question for shorter beginnings of the strings. A beginning of the first and a beginning of the second: that’s two numbers, so the notes go in a table and not a list.

> Rows for beginnings of “abcde”, columns for beginnings of “ace”. What goes in the first row and the first column?

Zeros. An empty string has nothing in common with anyone.

## Carry it out

```python
def longest_common_subsequence(a, b):
    table = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                table[i][j] = table[i - 1][j - 1] + 1
            else:
                table[i][j] = max(table[i - 1][j], table[i][j - 1])
    return table[-1][-1]
```

`table[i][j]` is the answer for the first i letters of `a` and the first j of `b`. That’s why letter i is at `a[i - 1]`. The offset is annoying, and the row and column of zeros it buys us are worth it.

Each cell looks at three neighbours: diagonally up-left on a match, above or to the left otherwise. We fill row by row, so all three are always ready.

Fill the table for “abcde” and “ace” on paper once. Really. It takes four minutes, and this whole family of problems will feel different afterwards.

## Look back

An empty string gives 0. Two equal strings match all the way down the diagonal and give their length.

O(m · n) time and space. Each row only looks at the one above, so you can keep two rows and bring the space down to the shorter string.

*Could you recover the sequence itself?* Start at the bottom-right corner and walk back. On a match, write down the letter and go diagonally. Otherwise go towards the larger neighbour. Read your notes backwards.

*Where is this used?* You see it every day. Treat a file as a sequence of lines, find the longest common subsequence of the old and new versions, and everything outside it is either a deletion or an addition. That’s a diff. Real tools use quicker methods, but that’s the question they answer.

Two sequences being compared from left to right almost always means a table with one along each side.

**What people call it:** dynamic programming, two-dimensional.
