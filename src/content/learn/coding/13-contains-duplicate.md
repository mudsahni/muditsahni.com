---
title: Contains Duplicate
group: 3
level: Easy
link: https://leetcode.com/problems/contains-duplicate/
---

You’re given a list of whole numbers. Return `True` if any number appears more than once, and `False` if they’re all different.

```text
[1, 2, 3, 1]  →  True
[1, 2, 3, 4]  →  False
```

## Understand the problem

*What’s wanted?* Only a yes or a no. You don’t have to say which number repeats, or how often, or where. When a question asks for this little, suspect that you can stop early.

> You’re collecting raffle tickets at a door and you’ve been told that two people have the same number. How do you catch them?

## Devise a plan

You could compare each ticket with every other ticket. That’s the everyone-shakes-hands plan, about n²/2 comparisons.

You could sort the tickets. Equal numbers then sit side by side, and one walk along the row finds them. O(n log n), and very little extra memory if you’re allowed to rearrange the list.

Or you could keep the tickets you’ve taken in a tray where any number can be found at a glance. A new ticket comes in, you look in the tray. If it’s there, shout.

*Which one is best?* It depends on what’s scarce. If memory is tight, sort. If time is, use the tray. Say both and pick one. The choosing is what they’re listening to.

## Carry it out

```python
def contains_duplicate(nums):
    seen = set()
    for num in nums:
        if num in seen:
            return True
        seen.add(num)
    return False
```

There’s a one-liner: `len(set(nums)) != len(nums)`. A set throws away repeats, so if it comes out shorter, there were some. It’s neat. It also reads the entire list even when the first two numbers are equal, and the loop doesn’t.

## Look back

An empty list has no duplicates, and the loop agrees.

O(n) time, O(n) space for the tray.

If you did Two Sum, you’ve seen this already. There you asked the tray “has my partner arrived?” and here you’re asking “have I arrived?” *Did you use the same method?* You did. Only the question changed.

Try bending it: what if a repeat only counts when the two copies are within `k` positions of each other? You’d still use a tray. You’d just have to start throwing old tickets out of it.

**What people call it:** hash set.
