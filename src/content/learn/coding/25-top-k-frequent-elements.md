---
title: Top K Frequent Elements
group: 5
level: Medium
link: https://leetcode.com/problems/top-k-frequent-elements/
---

Given a list of whole numbers and a number `k`, return the `k` values that appear most often, in any order. The answer is guaranteed to be unique.

```text
nums = [1, 1, 1, 2, 2, 3], k = 2  →  [1, 2]
nums = [7], k = 1                 →  [7]
```

Try to beat O(n log n).

## Understand the problem

*What’s wanted?* The values themselves, and not how often they occur. *In what order?* Any. That freedom will turn out to be worth something.

*What’s missing from the data?* We’re asked about frequency and the list doesn’t mention it. So there’s an unavoidable first errand: count.

> After counting `[1,1,1,2,2,3]` you have {1: 3, 2: 2, 3: 1}. What’s the simplest way to finish? Which part of its work is wasted?

## Devise a plan

Simplest: sort the values by count, take the first k. It’s fine. The sort costs O(m log m) for m different values, and it puts *everything* in order when all we needed was the top few.

One way to waste less is to keep a shortlist of k. Every value applies, and if it beats the weakest on the list, the weakest is out. To find the weakest quickly, use a heap. That’s O(n log k), and it’s what you’d want if the numbers kept streaming in.

There’s another way that needs no comparisons at all. *Look at the unknown.* What can a count be? At least 1. At most n, if the whole list is one number. That’s a small fixed range, and we know it in advance.

> If you had n empty shelves numbered 1 to n, what would you put on shelf 3?

Everything that appears three times. Fill the shelves, then walk from the highest shelf downwards picking things up until you have k. The shelves were in order before we started, so nobody had to sort anything.

## Carry it out

```python
from collections import Counter

def top_k_frequent(nums, k):
    shelves = [[] for _ in range(len(nums) + 1)]
    for num, count in Counter(nums).items():
        shelves[count].append(num)
    result = []
    for shelf in reversed(shelves):
        result.extend(shelf)
        if len(result) >= k:
            return result[:k]
```

We need `len(nums) + 1` shelves because shelf 0 exists and stays empty. It’s simpler to waste one shelf than to subtract one everywhere.

Several values can share a shelf. That’s why each shelf is a list.

## Look back

With one element, shelf 1 holds it, and we’re done.

Counting is O(n), filling the shelves is O(n) at worst, and so is walking them. O(n) altogether, with O(n) memory.

*Can you derive it another way?* The heap version is one line in Python, `heapq.nlargest(k, counts, key=counts.get)`. In an interview give both, and say when you’d choose each: shelves when the data is all here, the heap when it’s arriving bit by bit or k is tiny.

Shelves work whenever the thing you’re sorting by is a whole number in a small known range. Exam marks out of 100, ages, star ratings. Use the number as an address and there’s nothing left to sort.

**What people call it:** bucket sort by frequency, or a heap of size k.
