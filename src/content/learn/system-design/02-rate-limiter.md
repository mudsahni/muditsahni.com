---
title: Rate Limiter
group: 1
---

*“Our API is being hammered by a few clients. Design something that limits each client to a certain number of requests.”*

## Understand the problem

*What is the unknown?* For each request, one bit: let it through or turn it away.

*What is the condition?* It seems to be “at most 100 a minute”. Now find out what that means.

- Limited by what? User, API key, IP address, or a mixture? An office of 500 people can share one IP.
- Is the purpose fairness, protection or billing? If it’s protection, being roughly right is fine. If someone pays per request, it isn’t.
- What if the limiter itself fails? Do we let everyone in, or nobody?
- Are short bursts all right? A page that makes 20 calls as it loads isn’t an attack.

> Your limiter runs before *every* request in the company. What does that tell you about how fast and how reliable it needs to be?

It must add a millisecond or two at most. And if it falls over, it mustn’t take everything else with it. A guard at the door is useful only as long as people can still get through the door.

For numbers: a million requests a second across 200 gateway machines, 10 million active clients, a few dozen bytes each. That fits in under a gigabyte. The difficulty is speed and agreement, and not size.

## Devise a plan

*Start with a simpler problem.* One client, one machine.

**Count per minute.** Start again from zero at the top of each minute. Easy, and there’s a hole. 100 requests at 12:00:59 and another 100 at 12:01:00. Each minute is within its limit, and we’ve let through 200 in two seconds.

**Remember every request.** Keep a list of timestamps and count those in the last 60 seconds. Exact. And for a busy client you’re storing thousands of timestamps to decide on one request.

**Count, and blend.** Keep the counts for this minute and the last. If we’re 15 seconds into the minute, three quarters of the previous minute is still inside our 60-second view, so count it at 75%. Two numbers per client. It assumes that requests were spread evenly, which isn’t quite true. How wrong is it? Cloudflare [checked this on 400 million requests](https://blog.cloudflare.com/counting-things-a-lot-of-different-things/) and found that 0.003% were wrongly allowed or limited.

**Hand out tokens.** Picture a bucket that holds 20 tokens and gets a new one every 600 milliseconds. Each request takes one. If the bucket is empty, come back later.

> What do the two numbers of the bucket, its size and its refill rate, let you control separately?

The size is the burst you’ll forgive. The rate is the average you’ll insist on. That page with 20 calls loads happily, and nobody keeps up more than 100 a minute. This is my default, and I’d say why: clients behave in bursts, so the rule should have a word for bursts.

Now bring back the rest of the condition. There are 200 machines. If each counts for itself, a client can get 200 times its limit. If they all ask one place, that place becomes the slowest and most important thing we own.

## Carry it out

```flow
Client -> Gateway -(1 token?)-> Redis, split by client
Gateway -(yes)-> API
Gateway -(no: 429, Retry-After)-> Client
Rules service -(pushes limits)-> Gateway
```

The bucket itself needs no timer going round topping things up. When a request comes, work out how much would have dripped in since last time.

```python
class TokenBucket:
    def __init__(self, size, per_second, now):
        self.size, self.per_second = size, per_second
        self.tokens, self.last = size, now

    def allow(self, now):
        dripped = (now - self.last) * self.per_second
        self.tokens = min(self.size, self.tokens + dripped)
        self.last = now
        if self.tokens < 1:
            return False
        self.tokens -= 1
        return True
```

Two numbers per client, and that’s all.

With many machines there’s a trap. Two gateways read “1 token left” at the same moment. Both say yes. Reading, deciding and writing have to be one step that nobody can interrupt. In Redis that means a small Lua script, which runs from start to finish on its own. Take the time from Redis too, so that 200 slightly different clocks can’t disagree.

When you refuse, be useful. Send 429, and say in `Retry-After` when to come back. A client that isn’t told will retry immediately, and you’ll have made your own problem worse.

**If a round trip per request is too much**, let each gateway take tokens in small batches: “give me ten for this client”. Ten requests, one trip. You’ll be a little inaccurate at the edges. For protection, that’s a bargain. For billing, count elsewhere, properly, from the logs.

## Look back

- **Redis is unreachable.** Give up after a few milliseconds and use a rough local limit on each gateway. For most APIs you then let people in, since a limiter that’s down shouldn’t mean an API that’s down. For a login page you’d think harder, because the limiter may be all that stands between an attacker and a list of passwords. Say that the choice depends on what’s behind the door.
- **One huge client.** All its requests hit one Redis partition. The batches help. So does noticing that once a client is refused, the gateway can remember it for a second without asking again.
- **Someone sets a limit wrong.** Far likelier than a dead server. Let new rules run in “just tell me” mode first, logging whom they’d have refused.

**At ten times the load?** More Redis partitions, bigger batches. Clients are independent of each other, so it splits nicely.

**How do you introduce it?** Watch only, for two weeks. Look at who’d be affected and talk to them. Then enforce for a small part of the traffic, then for all.

**What does it cost?** A few machines. What it saves is easier to see: you no longer size the entire API for your worst-behaved customer.

*Look back at the method.* We gave up some accuracy on purpose, and we could say how much and why. Many designs become easy once you ask how wrong you’re allowed to be.
