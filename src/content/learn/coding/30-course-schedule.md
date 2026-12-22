---
title: Course Schedule
group: 5
level: Medium
link: https://leetcode.com/problems/course-schedule/
---

There are `n` courses, numbered from 0. You also get a list of pairs `[a, b]`, meaning you must finish `b` before you can take `a`. Is it possible to finish all the courses?

```text
n = 2, pairs = [[1, 0]]          →  True
n = 2, pairs = [[1, 0], [0, 1]]  →  False
```

## Understand the problem

*Draw a figure.* A dot for each course and an arrow from each prerequisite to the course it unlocks. The first example is one arrow. The second is two dots pointing at each other, each refusing to go first.

*Can you restate the problem?* When would it be impossible? Only if some group of courses is waiting on itself in a ring. A needs B, B needs C, C needs A. Everybody’s holding the door for someone else. If there’s no ring, there’s always somewhere to begin.

> Careful with the direction: in `[1, 0]`, which one comes first?

0 does. The pairs are written backwards from how you’d say it, and mixing this up is the commonest mistake here. (Funnily enough, for this yes-or-no question it wouldn’t change the answer. A ring reversed is still a ring.)

## Devise a plan

Don’t hunt for rings. Do what a student would do.

Which courses can you take in your first term? The ones with no prerequisites. Take them. Now cross them off everybody else’s list. Some courses that were blocked have nothing left to wait for. Take those next term. Continue.

This ends in one of two ways. You’ve taken everything, or there are courses left and every single one is still waiting for something. In that case they’re waiting for each other.

> For each course, what’s the least you need to know to run this process? Do you need the names of its prerequisites?

Not the names, just how many are left. When the number hits zero, it’s open. And for each course you need to know whom it unlocks, so you can go and tell them.

## Carry it out

```python
from collections import deque

def can_finish(n, pairs):
    unlocks = [[] for _ in range(n)]
    waiting_for = [0] * n
    for course, needed in pairs:
        unlocks[needed].append(course)
        waiting_for[course] += 1

    ready = deque(c for c in range(n) if waiting_for[c] == 0)
    taken = 0
    while ready:
        done = ready.popleft()
        taken += 1
        for course in unlocks[done]:
            waiting_for[course] -= 1
            if waiting_for[course] == 0:
                ready.append(course)
    return taken == n
```

Naming the pair `course, needed` in the loop is a small thing that prevents the big mistake.

*Can you prove it?* A course is taken only when everything it needed has been taken, so whatever order we produce is a legal one. If we get stuck, every remaining course has a remaining prerequisite. Start from any and keep following “what are you waiting for?” There are finitely many, so you must come back to one you’ve seen. There’s your ring.

## Look back

No pairs: everything is ready at once, True. A course that requires itself is never ready, False.

Each course is taken once and each arrow is followed once: O(n + p) for p pairs, in both time and space.

*Is there another way?* Walk along the arrows from each course, deeper and deeper, marking the ones on your current path. If you run into a mark, you’ve found a ring. It’s just as fast. I’d still choose the student’s method, because you can explain it to a person who has never heard of graphs.

Your build tool does this every time it works out what to compile first. So does a spreadsheet, and when it finds a ring it calls it a circular reference.

**What people call it:** topological sort (Kahn’s algorithm).
