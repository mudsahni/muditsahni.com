---
title: URL Shortener
group: 1
---

*“Design a service like TinyURL. Someone pastes in a long address and gets a short one. Anyone who opens the short one ends up at the long one.”*

That’s all you’re told. The rest is up to you to ask.

## Understand the problem

*What is the unknown?* Two operations: make a short link, and follow one. *What is the condition?* That’s what the interviewer is waiting for you to ask about.

Questions that change the design:

- How many links are created, and how many are followed? Links are written once and read for years, so expect many more reads.
- How short is short?
- Do links expire? Can people choose their own?
- Do we need click statistics? This one sounds harmless and changes a good deal, as you’ll see.

And questions that don’t: which colour, which framework, which cloud.

> Say 100 million new links a month and a hundred reads for each write. Work out reads and writes per second before you go on. Rough is fine.

A month has about 2.6 million seconds. So roughly 40 writes a second and 4,000 reads, perhaps 10,000 at busy times. Five years of links is 6 billion. At 500 bytes each, that’s 3 TB.

Now look at those numbers and draw a conclusion, because that’s the point of having them. 40 writes a second is nothing. 3 TB is a few disks. The only interesting thing here is that reads must be fast and must never fail. A dead shortener breaks every link that anybody has ever printed on a poster.

## Devise a plan

*Do you know a related problem?* It’s a dictionary. Short code in, long address out. If it had to run on one computer for a week, you’d be done in ten lines.

So where’s the hard part? In a word: names. Where does the code come from, and how do you know nobody else has it?

**Idea one: hash the address.** Take a hash of the long URL and keep the first 7 characters. No coordination needed. But with 7 characters and billions of links, two addresses will sooner or later land on the same code. So each write has to check, and retry with a little salt if it’s taken. It works.

**Idea two: count.** The first link is number 1, the next is number 2. Write the number using 62 symbols (a–z, A–Z, 0–9) and it’s short. No collisions, ever, and nothing to check.

> How many codes can you make with 7 characters from 62 symbols? Is that enough?

62⁷ is about 3.5 trillion. At 100 million a month it’ll see us out, along with several generations of our descendants.

Counting has two problems. One counter is one thing that can fail. And if my link is `000004k`, I can guess that `000004j` exists and read somebody else’s. *Can you fix one at a time?*

For the first, hand out numbers in blocks. Each server asks for a thousand at once and uses them privately. The central counter gets bothered once every thousand links. If a server dies, up to a thousand numbers are lost. We have trillions. Nobody will weep.

For the second, shuffle the number before writing it down, with a reversible scramble that never sends two numbers to the same place. The links look random and still can’t collide. Be honest in the interview: this stops casual browsing and it isn’t security. If a link must be private, it needs a proper login behind it.

## Carry it out

```flow
Browser -(GET /k3Xp9a2)-> CDN / edge -(miss)-> Redirect service -(miss)-> Cache -(miss)-> Links store
Creator -(POST /links)-> Link service -(block of 1,000)-> Counter
Link service -> Links store
Redirect service -(click event)-> Queue -> Click statistics
```

Keep reading and writing apart. They have different loads, and a bug in the page for creating links shouldn’t break the ones that exist.

The store holds `code → long_url, owner, created_at, expires_at`. We only ever look things up by code, never “all links whose address contains cats”. So a key-value store partitioned by code is a natural fit. So is a well-kept Postgres with replicas, at this size. Say so. Choosing the boring option with a reason scores better than reaching for the fashionable one without.

Here’s the interesting part, small enough to read:

```python
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
SPACE = 62 ** 7
STEP = 1_580_030_173_987   # shares no factor with SPACE

def code_for(number):
    scrambled = number * STEP % SPACE
    code = ""
    for _ in range(7):
        scrambled, digit = divmod(scrambled, 62)
        code = ALPHABET[digit] + code
    return code
```

Why can’t two numbers collide? Multiplying by something that shares no factor with the size of the space is like walking round a circular track with a stride that doesn’t divide it evenly. You step on every spot once before you return to the start.

**301 or 302?** A 301 says the address has moved permanently, so browsers remember it and stop asking you. Fast, cheap, and you lose sight of the clicks and can’t change the target. A 302 brings everyone back to you each time. If statistics matter, it’s 302. There’s that harmless question from step one.

Send the click to a queue and redirect at once. Nobody should wait for a page because your statistics database is having a bad morning.

## Look back

*Check each part of the condition.* Fast reads: popular links are answered from the edge or the cache. Unique: by arithmetic. Survives failure: let’s break some things.

- **The cache dies.** All 10,000 reads a second go to the store. Can it take them? Size it so it can, or have several cache nodes and lose one at a time.
- **The counter dies.** Servers carry on with the block they have. Creating links stops only if it’s down for long. Reads don’t notice.
- **One link goes viral.** A single key gets all the traffic. This is what the edge cache is for, and a few seconds of in-memory caching on each server does the rest.
- **People send spam and phishing.** Now you’re the helpful middleman. Check addresses against a blocklist when they’re created and again later, since a harmless page can turn nasty. Few candidates bring this up.

**At ten times the load?** 100,000 reads a second is more edge and more cache. The design doesn’t change. Storage at 30 TB needs partitioning, and we already look things up by one key.

**Moving from an old system?** Keep the old codes working for ever. Import them, make the new counter start in a range they can’t occupy, send reads to the new store first and fall back to the old, and retire the old one when the fallback goes quiet.

**What does it cost?** The storage is small change. Serving redirects is most of the bill, so each percent of traffic the edge absorbs is worth having.

*Where else will you use this?* Handing out numbers in blocks turns up whenever many machines need unique names without asking permission each time.
