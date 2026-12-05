# Project brief: WHO.DLE

## The competition
- I’m entering the Presidential SI Challenge (Standard Track), a national K–12 competition. My age group: Middle school (grades 6–8)
- Judges score only a written entry (a PDF of up to 10 pages) and a video of up to 4 minutes. They reward a clear understanding of the problem and a sensible use of AI.
- My deadlines: Deadline(dec. 18 2026) and registration deadline(dec 23 2026)

## The problem
- People in America struggle with jobs our average iq is dropping
- Impact area: Something else
- Why it matters (impact): People can get ideas on what job they want to do.
- Evidence it’s real: https://blog.csba.org/lack-of-exposure-careers/
5 percent more students have an aptitude for careers in computers and technology than interest; 66 percent more have an aptitude for careers in advanced manufacturing than interest; 48 percent more students have an aptitude for careers in agriculture and natural resources than interest; and 43 percent more have an aptitude for careers in health science than interest.
- What people told me: Salt liked it. He said that everyone in his college class talked about becoming a software engineer and he had no idea about all the other jobs that existed for his major.

## My solution
- My AI’s job: My AI helps by telling people about different jobs, which works better than google because mine uses real data.
- Tools that already exist, and how mine is different: CareerOneStop + American Job Centers is built for adults who need a job now, not a student, but mine is also for students.  My Next Move gives you a ranked list of job titles mine is different because it's fun to use.
- Safety plan: Confident fake facts
Goes wrong: Made-up salary, a training program that doesn't exist, a dead link, "this field is booming" when it's shrinking. Someone spends money or moves because of it.
We do: Every answer cites a real record (BLS / O*NET) with a checked date, links come only from an approved list, estimates are labeled "rough estimate," and when there's no source the AI says "I don't know — check with a counselor" instead of guessing.

Kids typing private information
Goes wrong: Names, school, town, age, disability, immigration status, family income — or a whole résumé with a phone number or SSN — sitting in your database, your logs, and your AI provider's logs.
We do: No account needed to browse, no name/address/SSN fields, and a visible warning above the box: "Don't type your address, phone number, ID numbers, or anything private." Auto-hide emails and phone numbers in what's saved.

Crisis, abuse, or bullying disclosures
Goes wrong: Someone types "I'd be better off gone" or "things are bad at home," and the bot keeps talking about careers.
We do: Stop the career topic, respond warmly, show 988lifeline.org, say "please tell a trusted adult," and point to stopbullying.gov. Test this with real phrasings before launch.

## My MVP features (build these first, in this order)
1. ask questions about their job
2. play the game
3. the linkedin database
4. The AI gives correct, safe answers to real questions.

## Maybe later (not yet)
- put in the summary page + job advice section

## My AI’s instructions
- When it answers: At the summary stage Job Bot will demotivate you
- Its job: It's job is to help you figure out career paths.
- Who it talks to and how to sound: The Ai will be talking to the people who use this sight who either play or learn more careers. It should sound like a teacher.
- Facts it must use: How well they did
What questions they got wrong
Asking about what the user is having trouble with/ what job they're interested in
- Rules it must follow: Make fun/question the user. We don't want the Ai to make judgement calls. It should just give advice.
- How to answer: The AI should answer like
Wow that's great. Here's what you need to know

## The game
- What the player does over and over: ___
- How you win or lose: ___

---

# V1 build decisions (added by the builder)

These fill in the two blank game fields without changing the brief above.

- **What the player does over and over:** Reads one anonymized LinkedIn profile
  (employer, skills, education, career length) and picks the job that matches it from
  four colored shape cards. Three cases per shift, 20 seconds each.
- **How you win or lose:** Correct answers add points plus a time bonus. Wrong answers
  or running out of time cost one of three lives. Finish all three cases to complete the
  shift; lose all three lives and the shift ends early.
- **One level:** 3 cases, about one minute of play, then a Job Bot summary and a short
  question box. AI is called only at the summary stage.
- **Data:** 10 curated cases sampled from the project's 1,681 anonymized LinkedIn
  profiles. Names are already reduced to initials; employer names and facts stay real,
  while emails/phone numbers are never shown.
- **Sources:** BLS Occupational Outlook Handbook records, checked 2026-12-04. The game
  shows the exact record link for every role in the shift.
