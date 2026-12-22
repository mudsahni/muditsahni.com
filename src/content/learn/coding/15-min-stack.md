---
title: Min Stack
group: 3
level: Medium
link: https://leetcode.com/problems/min-stack/
---

Build a stack with the usual moves (`push`, `pop`, `top`) and one more, `get_min`, which returns the smallest value in the stack at that moment. Each of the four must take constant time.

```text
push(-2), push(0), push(-3)
get_min()  →  -3
pop()
top()      →  0
get_min()  →  -2
```

## Understand the problem

*What’s the hard part?* Three of the four operations come free with any list. So the problem is `get_min`, and the word *constant*. You’re not allowed to go looking through the stack.

> Your first thought may be to keep one variable with the smallest value so far. Run the example with that. Where does it break?

It breaks after the `pop`. The -3 leaves, your variable still says -3, and you have no idea what the smallest was before that. The variable knew the present and had forgotten the past.

## Devise a plan

So what did we need? The minimum *as it was* before the -3 arrived. And before the 0 arrived. We need the history.

Here’s what makes it manageable. A stack only changes at the top. When you remove something, the stack goes back to exactly the state it was in before that thing was added. So if you wrote down the minimum at each moment on the way up, the right one will be waiting for you on the way down.

Imagine a stack of plates where each plate has a sticky note saying “the smallest number from me down to the bottom”. Pushing means writing one note, which takes one comparison: the new value against the note on the plate below. To find the minimum, read the top note. Popping takes the plate and its note together.

> The values 5, 3, 8, 1 are pushed in that order. What do the four notes say?

5, 3, 3, 1.

## Carry it out

```python
class MinStack:
    def __init__(self):
        self.plates = []

    def push(self, val):
        smallest = min(val, self.plates[-1][1]) if self.plates else val
        self.plates.append((val, smallest))

    def pop(self):
        self.plates.pop()

    def top(self):
        return self.plates[-1][0]

    def get_min(self):
        return self.plates[-1][1]
```

Is each note right? The smallest of “me and everything below” is the smaller of me and the smallest of everything below. The plate underneath already has that second number written on it. If its note is right, so is mine, and the first plate’s note is right by definition.

## Look back

Push two equal minimums and pop one. Each has its own note, so the survivor still says the right thing. Keep that case in mind if you try the space-saving version, where a second stack stores only new minimums. There you must record ties too, or popping one twin loses them both.

All four are O(1). We pay one extra number per plate, O(n) space.

When something can be undone, don’t try to calculate your way back. Save a small summary at each step, and going back is just looking at the earlier page. Database snapshots and the undo button in your text editor are bigger versions of the sticky note.

**What people call it:** stack that stores extra state.
