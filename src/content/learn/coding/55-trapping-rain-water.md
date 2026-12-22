---
title: Trapping Rain Water
group: 10
level: Hard
link: https://leetcode.com/problems/trapping-rain-water/
---

You’re given a row of wall heights, each wall one unit wide. After heavy rain, how much water stays trapped between the walls?

```text
[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]  →  6
[4, 2, 0, 3, 2, 5]                    →  9
```

## Understand the problem

*Draw a figure.* Bars of the given heights, with the dips shaded in. The rain runs off both ends, since there’s nothing beyond the first and last wall to hold it.

It’s tempting to look for pools: here’s a left bank, here’s a right bank, here’s a pool in between. That gets messy quickly, because pools can contain smaller pools.

> Forget the pools. Stand on top of one wall, say the 0 at position 5 in the first example. How deep is the water right there, and what decides it?

It’s 2 deep. To your left the tallest wall is 2, to your right it’s 3. The water rises until it spills over the lower of them.

## Devise a plan

That’s the whole question asked about one position: *water above me = min(tallest on my left, tallest on my right) − my height.* If I’m taller than one of them, there’s none.

Add it up over all positions. Now it’s about computing those two maximums cheaply.

In Product of Array Except Self each position also needed to know something about both its sides, and we made one walk from each end. *Could you use its method?* Directly. One walk from the left recording the tallest so far, one from the right, then a pass to add up. O(n) time, O(n) memory. If you get here in an interview, you’ve solved it.

*Can you do without the memory?* Put a finger at each end. Let each remember the tallest wall it’s seen. Say the left finger has seen 2 and the right finger 5.

> What do you know about the water at the left finger, even though you haven’t seen the walls in the middle?

The left side’s tallest is 2, and you know that exactly. The right side’s tallest is *at least* 5. So the smaller one is 2, whatever’s in the middle. You can settle this position and move on. Always work on the side with the lower maximum, because that side’s answer can’t change any more.

## Carry it out

The version that says what it means:

```python
def trap_with_two_rows(height):
    n = len(height)
    left, right = [0] * n, [0] * n
    for i in range(1, n):
        left[i] = max(left[i - 1], height[i - 1])
        right[n - 1 - i] = max(right[n - i], height[n - i])
    return sum(max(0, min(left[i], right[i]) - height[i]) for i in range(n))
```

And with two fingers:

```python
def trap(height):
    left, right = 0, len(height) - 1
    left_max = right_max = 0
    water = 0
    while left <= right:
        if left_max <= right_max:
            left_max = max(left_max, height[left])
            water += left_max - height[left]
            left += 1
        else:
            right_max = max(right_max, height[right])
            water += right_max - height[right]
            right -= 1
    return water
```

In the second one we update the maximum before subtracting. If this wall is the tallest so far, we subtract it from itself and add nothing, so there’s no need for a special check.

## Look back

A slope that only goes up holds no water, and in the code each wall is its own maximum. An empty list gives 0.

O(n) time for both, O(1) space for the second.

*Have you seen those two fingers before?* In Container With Most Water you dropped the shorter wall because it had had its best day. Here you settle the lower side because its answer is final. The same move, for a related reason: the lower side is the one in charge.

What cracked it was changing the question. “Find the pools” is a nightmare. “How deep is it where I’m standing?” is a line of arithmetic. When the whole is messy, ask what a single position contributes and add them up.

**What people call it:** prefix and suffix maximums, or two pointers.
