---
title: Kth Largest Element in an Array
group: 7
level: Medium
link: https://leetcode.com/problems/kth-largest-element-in-an-array/
---

Given an unsorted list of numbers and a number `k`, return the k-th largest. That means k-th when sorted, so repeated values each count. Can you do it without sorting the whole list?

```text
[3, 2, 1, 5, 6, 4], k = 2           →  5
[3, 2, 3, 1, 2, 4, 5, 5, 6], k = 4  →  4
```

## Understand the problem

*What’s wanted?* One number.

*What about ties?* In the second example, sorted from the top, we get 6, 5, 5, 4. The two 5s take second and third place, so the fourth is 4. If ties were counted once, the answer would be 3. The question says which it is. Real ones may not, so ask.

> If you sort the list and read off the answer, what have you paid for that you didn’t use?

The order of everybody else. You’ve ranked the entire marathon to find out who came second.

## Devise a plan

Sorting is O(n log n) and it’s your baseline. It’s one line, so state it first.

Two ways to do less.

**A shortlist.** Keep only the k best you’ve seen. When a new number arrives, put it on the list and drop the weakest. At the end the weakest person on the shortlist is the k-th largest. The only thing you ever need to find quickly is the smallest of the list, and a heap does that. O(n log k).

**A guess.** Pick any number from the list, say 4, and split everyone into three groups: bigger than 4, equal to 4, smaller than 4. Suppose two are bigger and k is 2. Then the answer is in the bigger group, and *you can forget everyone else*. If k were 3 you’d be pointing at the 4 itself. If it were 5, you’d go to the smaller group.

> In the last case you go to the smaller group looking for the 5th largest overall. Which place are you now looking for within that group?

Subtract the people you’ve left behind: 5 − 2 bigger − 1 equal = 2nd largest there. Forgetting to adjust is the usual mistake.

## Carry it out

The shortlist, using Python’s heap, which always keeps the smallest at the front:

```python
import heapq

def find_kth_largest(nums, k):
    shortlist = []
    for num in nums:
        heapq.heappush(shortlist, num)
        if len(shortlist) > k:
            heapq.heappop(shortlist)
    return shortlist[0]
```

It feels upside down to use a *min* heap for the *largest*. Think about which question you need answered quickly. It’s “who’s next to be thrown off the list?”, and that’s the smallest.

And the guess, known as quickselect:

```python
import random

def find_kth_largest_by_guessing(nums, k):
    pivot = random.choice(nums)
    bigger = [n for n in nums if n > pivot]
    equal = [n for n in nums if n == pivot]
    if k <= len(bigger):
        return find_kth_largest_by_guessing(bigger, k)
    if k <= len(bigger) + len(equal):
        return pivot
    smaller = [n for n in nums if n < pivot]
    return find_kth_largest_by_guessing(smaller, k - len(bigger) - len(equal))
```

## Look back

How fast is guessing? A typical guess throws away a good part of the list. If it were half each time, the work would be n + n/2 + n/4 + …, which never reaches 2n. So O(n) on average. If your guesses are terribly unlucky it’s O(n²), which is why we pick at random and don’t always take the first one. A sorted list with first-element guesses is the classic disaster.

Quicksort does this same split and then sorts *both* sides. We only needed to visit one, and that’s the difference between n log n and n.

*Which would you use?* If the numbers arrive one at a time, or there are too many to hold, take the shortlist. If they’re all in memory and you want speed, guess. Explaining that choice is worth more in the interview than either piece of code.

**What people call it:** min-heap of size k, or quickselect.
