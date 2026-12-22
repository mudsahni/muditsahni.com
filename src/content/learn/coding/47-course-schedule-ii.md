---
title: Course Schedule II
group: 8
level: Medium
link: https://leetcode.com/problems/course-schedule-ii/
---

There are `n` courses, numbered from 0, and pairs `[a, b]` meaning that `b` must be done before `a`. Return an order in which you could take all the courses. If there’s none, return an empty list. Any valid order will do.

```text
n = 2, pairs = [[1, 0]]                          →  [0, 1]
n = 4, pairs = [[1, 0], [2, 0], [3, 1], [3, 2]]  →  [0, 1, 2, 3] or [0, 2, 1, 3]
n = 2, pairs = [[0, 1], [1, 0]]                  →  []
```

## Understand the problem

*Have you seen it before?* A few days ago, in Course Schedule. That one asked *whether* you can finish. This one asks *how*.

*Is the answer unique?* The second example says it isn’t. Courses 1 and 2 don’t care about each other.

> Before anything else, try to remember how you answered the first version. Can you explain it without looking?

If you can’t, go back to Course Schedule and come here afterwards. That isn’t cheating. It’s the point of doing them a few days apart.

This time the direction of the pairs does matter. Get it backwards and you’ll return the order in reverse, with the final exam first.

## Devise a plan

*Could you use its method?* The student’s way was: take everything that has nothing left to wait for, cross it off, see what opens up, repeat. We counted how many courses were taken and compared with n.

The order was there all along. We were taking the courses one by one and only wrote down how many. Now write down which.

> Can an order produced like this ever break a rule?

No. A course is taken only when its count of missing prerequisites has reached zero, and each of those was crossed off by being taken earlier.

## Carry it out

```python
from collections import deque

def find_order(n, pairs):
    unlocks = [[] for _ in range(n)]
    waiting_for = [0] * n
    for course, needed in pairs:
        unlocks[needed].append(course)
        waiting_for[course] += 1

    ready = deque(c for c in range(n) if waiting_for[c] == 0)
    order = []
    while ready:
        done = ready.popleft()
        order.append(done)
        for course in unlocks[done]:
            waiting_for[course] -= 1
            if waiting_for[course] == 0:
                ready.append(course)
    return order if len(order) == n else []
```

The last line needs care. With a ring somewhere, we’d still have collected the courses outside it, and a partial order isn’t what they asked for.

## Look back

No pairs: any order, and we return 0 to n - 1. A ring: an empty list.

O(n + p) time and space, as before.

*There’s a second way and it’s worth knowing.* Pick any course, and before writing it down, go and deal with everything it unlocks, all the way. Write it down only when you’re finished with those. The result comes out back to front, so reverse it. It works because a course is written after everything that depends on it. You still need to watch for rings along the current path.

*What if they want the alphabetically first order, or the one that does urgent things earlier?* Replace the queue with a heap. The set of ready courses is a set of free choices, and you can bring any preference you like to it. That’s the best thing about the student’s method: at every moment you can see your options.

*And if you can take any number of courses at once, how many terms do you need?* Empty the whole queue each term, and count the rounds. You’ve done that as well, with floors and with oranges.

**What people call it:** topological sort (Kahn’s algorithm).
