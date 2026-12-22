---
title: Container With Most Water
group: 7
level: Medium
link: https://leetcode.com/problems/container-with-most-water/
---

You’re given a row of heights, one vertical line per position. Choose two lines. Together with the ground they form a container, and its water level is set by the shorter one. What’s the most water any pair can hold?

```text
[1, 8, 6, 2, 5, 4, 8, 3, 7]  →  49    (the 8 at position 1 and the 7 at position 8)
[1, 1]                       →  1
```

## Understand the problem

*Draw a figure.* Two walls and a flat water line. The amount is width × height, where the width is the distance between the walls and the height is the lower wall. Pour more in and it runs over the short side.

The lines in between don’t matter. Pretend they’re drawn on glass.

> In the first example the two 8s are the tallest lines. Why aren’t they the answer?

They’re five apart, and 5 × 8 is 40. The 8 and the 7 are seven apart: 7 × 7 is 49. Width competes with height, and that’s the whole tension.

## Devise a plan

Every pair would be n²/2 checks. We’d like to rule out lots of pairs at once.

Start with the widest container there is, the first line and the last. Nothing else can beat it on width. So the only hope of improvement is more height, and we have to move one of the walls inwards to look for it. Which one?

Say the left wall is 1 and the right wall is 7. The water level is 1. Suppose you move the right wall, the tall one. The container gets narrower. Can the level rise? No, because the left wall still holds it at 1. So you’ve lost width and gained nothing. That goes for *every* position of the right wall.

> So what have you just learned about the short wall?

It’s already had its best day. Its partner was as far away as possible, and no other partner could raise the level above its own height. Cross it out and move that finger inwards.

You’ve met this argument in Two Sum II. Each step removes one candidate for good, and you can say exactly why.

## Carry it out

```python
def max_area(height):
    left, right = 0, len(height) - 1
    best = 0
    while left < right:
        level = min(height[left], height[right])
        best = max(best, level * (right - left))
        if height[left] < height[right]:
            left += 1
        else:
            right -= 1
    return best
```

*What about a tie?* If both walls are 5, move either. For a later pair that uses one of them to be better, it would need a higher level than 5, and that wall won’t allow it. So both have had their best day.

## Look back

On the example, the first container is 1 × 8 = 8. The 1 is dropped. Then 8 and 7 give 49, found on the second try, and everything after that is narrower and no better.

n - 1 moves, O(n) time, O(1) space.

*Can you explain it to someone in two sentences?* “Start as wide as possible. The shorter wall can never do better than it’s doing now, so let it go.” If you can say that in an interview, the code is a formality. If you can only write the code, expect the question *but why don’t you miss anything?*

**What people call it:** two pointers.
