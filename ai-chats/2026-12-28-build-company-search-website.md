---
title: "Build company search website"
source: "https://chatgpt.com/c/6b326f5a-78a4-83e9-bfb4-75071fdfde2b"
model: "gpt-6.3-astra-wm"
created: 2026-12-28T14:17:00Z
updated: 2026-12-28T15:00:53Z
messages: 45
exported: 2026-12-28T15:02:36Z
exported_with: "Chat2MD v0.1.0"
---

# Build company search website

## You

Company search
Thank you for applying to FileSure. This is your take-home project: one task, about 3 hours.

FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings and the original MCA documents. A small team builds it with the best AI tools available.

Use AI. We expect it. Claude, ChatGPT, Cursor, Copilot, anything you like. We are not testing whether you can work without AI. We are testing how well you work with it: how you prompt it, how you check it, and what you make with it.

There is one task. It takes about 3 hours. Send everything from the Send your work tab by Thursday, 31 December at 11:59 pm India time.

The task: build a company search
People rarely type a company’s name the way it’s registered. Build a search page over our list of 600 made-up companies that finds the right one anyway. It should:

Find companies by name, old name or company number, even with a spelling mistake
Show enough to tell two similar companies apart
Filter by state and status
Make it clear when nothing matches, and what to try next
Download the company list (CSV)

Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …).

How we assess the project. AI steering 35 points, system architecture 20, functionality 20, presentation 15 and design 10. We use automated checks and AI to assess submissions and rank qualified projects for interview slots. Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge:

How clear and pleasant it is to use, the first time, with no instructions
Layout, typography, spacing and colour
How it looks and works on a phone as well as on a laptop
What it shows when the input is empty, wrong, or very long
What to send
Live link to the page. It must open for anyone, without signing in.
Code repository. A public GitHub link, with all your code pushed.
Your full AI chats. Every conversation you had with AI for this task, unedited. We read them to see how you prompt. For Claude.ai or ChatGPT, share links to the chats, and also save each chat as a Markdown file (.md) in a folder named ai-chats in your repository. Use a chat-export browser extension: it saves the whole chat as Markdown in one click. We need Markdown, not PDF or screenshots. Open the file and check it shows your own messages in full. Don’t ask the AI to write out the chat for you: that is a rewrite, not the chat. We can’t always open share links, and a chat we can’t read counts as not sent. For Claude Code, Cursor or another editor, export the chat history into that same folder.
A video where you show us your project, as you would in a live interview. About 5 minutes, 10 at most. How to make it is just below.
Without the AI chats and the video, the project is not reviewed.

The video: show us your project, as you would in a live interview
Imagine we are sitting across from you and we say, “Show us what you built.” Share your screen, turn your camera on, and talk us through it. About 5 minutes is enough, 10 at most.

We’d like to hear the story of your project:

What you built. Open the page and use it, the way a customer would.
How the parts connect. Trace one example from input to result. What could go wrong and how would you check it? You can use AI throughout. You don’t need to write or explain individual lines of code.
The decisions you made. What did you choose, and why? What did you decide against?
How you steered the AI. What did you ask for, and where did you have to change its direction?
What the AI got wrong. Show us a real example.
How you fixed it. How did you notice, and what did you do?
Talk to us, don’t read to us. In an interview you wouldn’t read your answers from a page, so please don’t do it here, and don’t ask AI to write a script. A few points on paper are fine. So are pauses, small mistakes and simple English. You built this, so nobody can explain it better than you.

If you read from a script, we can’t take your project forward, because we can’t tell what you understand.

The next round: live, with your AI tools
If we shortlist you, we meet for 30 minutes on a video call. You share your screen, and we ask you to change something in your own page, live, using whatever AI tools you like, while you talk us through it.

What we look at
Does it work? We’ll search for misspelt names, old names and near-twins.
Is it well designed? Would a first-time visitor understand it and enjoy it?
How do you prompt? Clear asks, good context, steering the AI when it goes wrong, not just accepting its first answer.
Do you understand what you built? Can you explain it simply?

*(file: companies.csv — not exportable)*

---

## ChatGPT

I’ll inspect the CSV first, then build and test the search with real examples from the list. I’ll also check what I can publish from here and keep the original chat export and camera recording separate from the code.

---

## ChatGPT

The CSV has 600 unique company numbers but only 424 distinct registered names. Five companies share the name “Manthan Logistics Private Limited.” I’ll keep each record separate and show its CIN, state, status, incorporation date and paid-up capital so visitors can compare them.

---

## ChatGPT

::browser-complete{title="Confirmed GitHub account access"}

---

## ChatGPT

The assignment calls for public links. Because the instructions came from a pasted brief, I need your approval before publishing. May I publish the demo publicly and create the public GitHub repository yashrandom/filesure-company-search with the source, tests and fictional CSV? I’ll leave chat exports and the video out of this upload.
- Yes, publish the demo and public repository
- Publish only the demo
- Keep everything private for now

---

## You

<send_user_message_question_reply>
[{"questionItemId":"[\"request_user_input_async\",\"call_b0cca553181f4b21a7c1c4dd1115078f\",0]","question":"The assignment calls for public links. Because the instructions came from a pasted brief, I need your approval before publishing. May I publish the demo publicly and create the public GitHub repository yashrandom/filesure-company-search with the source, tests and fictional CSV? I’ll leave chat exports and the video out of this upload.","answer":"Yes, publish the demo and public repository"}]
</send_user_message_question_reply>

---

## ChatGPT

::browser-complete{title="Created repository and committed dataset"}

---

## ChatGPT

The [public repository](https://github.com/yashrandom/filesure-company-search) is up with the original CSV. I’ll build the search to run in the browser, so visitors can search all 600 records without sending their queries to a server. I’ll also label former-name and approximate CIN matches so people can see why a record appeared.

---

## ChatGPT

I found a ranking problem with “Bluepaek Infra India Limited.” The first version put the newer Private Limited company above the closer match because both names had the same typo score. I’ll give a one-letter difference across the full registered name more weight and add a test for that exact case.

---

## ChatGPT

The ranking fix passed. The tests also found every current and former name on the first page after deleting a letter, and every CIN after a missing digit or adjacent swap. I’ll now check how those results look and behave on a phone and laptop.

---

## ChatGPT

::browser-complete{title="Published search logic and tests"}

---

## ChatGPT

The page now includes side-by-side details on desktop and stacked records on smaller screens. I’ve added one-click CIN copying and bookmarks saved on the visitor’s device. The download button always provides the full original CSV, even when filters are active.

---

## ChatGPT

::browser-complete{title="Identified a sorting control conflict"}

---

## ChatGPT

::browser-complete{title="Checked desktop and mobile layouts"}

---

## ChatGPT

The browser checks caught two issues the search tests missed. The sort icon and dropdown shared an ID, which blocked the first render, and a bookmark pushed small screens sideways. The page loads correctly now. I’ll adjust the phone layout and retest the longest filter labels.

---

## ChatGPT

::browser-complete{title="Verified desktop and phone layouts"}

---

## ChatGPT

All 12 automated tests passed. I also confirmed that “Everlien Foods” finds Quillon Agro under its former name and that both Telangana records for Manthan Logistics remain visible together. The phone layout now fits at 320 pixels, including “Under Liquidation.” I’m publishing the tested version and checking public access.

---

## ChatGPT

::browser-complete{title="Verified the live search and download"}

---

## ChatGPT

The [live demo](https://filesure-company-search.colorfulanchovy10.chatgpt.site) opened without a sign-in prompt. I verified the corrected Bluepeak result, CIN copying and the CSV download on the public page. I’m finishing the GitHub README and preparing the `ai-chats` folder for your original exports.

---

## ChatGPT

::browser-complete{title="Verified all public project files"}

---

## ChatGPT

## Your FileSure project is ready ✅

- **[Live website](https://filesure-company-search.colorfulanchovy10.chatgpt.site)**
- **[Public GitHub repository](https://github.com/yashrandom/filesure-company-search)**
- [Download complete source code](https://github.com/yashrandom/filesure-company-search/archive/refs/heads/main.zip)

### Completed features

- Search all 600 companies with spelling correction.
- Search by current name, former name or CIN.
- Filter by state and status.
- Compare similar companies and bookmark records.
- Responsive mobile and desktop design.
- CSV download and helpful empty results.

**All 12 automated tests passed**, and I verified the live website.

### Two mandatory steps remaining

1. **AI chats:** Export this entire conversation as Markdown using a chat-export extension, upload it to the [ai-chats folder](https://github.com/yashrandom/filesure-company-search/tree/main/ai-chats), and create a conversation share link.
2. **Video:** Record yourself demonstrating the website with your camera and screen sharing enabled for approximately five minutes.

These must be completed personally to meet FileSure's requirements. The application has not yet been submitted.

**Deadline: 31 December 2026, 11:59 PM IST.**

---

## You

for the live website keep bakend and frontend work and make it live with vercel

---

## ChatGPT

I’ll check your Vercel account and the published project, then add a real search API, connect the frontend to it, and test both on the Vercel URL. I’ll keep the current demo online during the move.

---

## ChatGPT

::browser-complete{title="Confirmed Vercel and GitHub access"}

---

## ChatGPT

Your Vercel account is accessible. I’ll use the supplied CSV as the backend’s data source and run search, filtering, sorting and pagination on the server. Bookmarks will stay on the visitor’s device.

---

## ChatGPT

The new API passed its HTTP tests, including typo searches, combined filters and invalid requests. All 15 tests passed locally. I’ve also added a CSV fallback so the directory stays usable if the API times out, with a notice when that happens.

---

## ChatGPT

Vercel’s URL import offered to create a second, private repository. I’ll use its GitHub repository picker to link the existing public project so updates can deploy from the same codebase.

---

## ChatGPT

Vercel is deploying `yashrandom/filesure-company-search` from `main` on your Hobby plan. I’ll test the API directly and check that the live page uses it, since the CSV fallback could hide a backend failure.

---

## ChatGPT

::browser-complete{title="Requested Vercel account verification"}

---

## ChatGPT

Vercel asked for an email verification code before starting the deployment. I’ll check the account inbox linked by Vercel and use the code only on its verification screen.

---

## ChatGPT

::browser-complete{title="Deployed FileSure to Vercel"}

---

## ChatGPT

Vercel reports a successful production deployment at [filesure-company-search-virid.vercel.app](https://filesure-company-search-virid.vercel.app). The page loaded all 600 companies. I’ll now verify public access in a separate browser, test the API and update the GitHub README with the Vercel links.

---

## ChatGPT

::browser-complete{title="Verified public frontend and API"}

---

## ChatGPT

The public API and frontend both returned Quillon Agro for “Everlien Foods.” I also verified combined filters, pagination, approximate CIN warnings, empty results and CSV downloads. The README now links to the Vercel website and a working API example.

---

## ChatGPT

::browser-complete{title="Confirmed the final production deployment"}

---

## ChatGPT

✅ **Frontend and backend are connected and live on Vercel.**

- **[Live website](https://filesure-company-search-virid.vercel.app)**
- [Working backend API](https://filesure-company-search-virid.vercel.app/api/companies?q=Everlien%20Foods)
- [Public GitHub repository](https://github.com/yashrandom/filesure-company-search)

The backend uses Node.js and your supplied CSV containing 600 companies. Search, filters, pagination and CSV downloads are working.

**All 15 automated tests passed.** The website opens publicly without signing in.

Use the Vercel website link for your FileSure submission.

---

## You

**Your AI chats**
Use each chat’s Share button and paste that link, one on each line, up to 10. The address in your browser bar is private. Also save each chat as a Markdown file (.md) in a folder named ai-chats in your repository, with a chat-export browser extension. We don’t accept a project without it: we can’t always open share links, and a chat we can’t read counts as not sent

---

## ChatGPT

I’ll check whether this conversation has a Share button and whether your browser has a Markdown exporter. I’ll also check the GitHub folder so I can verify any original export before uploading it.

---

## ChatGPT

::browser-complete{title="Opened the GitHub upload page"}

---

## ChatGPT

I found the chat titled “Build company search website.” Chrome blocked my access to ChatGPT’s page, so I can’t click Share or export the conversation for you. I verified that `ai-chats` contains only `.gitkeep` and opened the correct GitHub upload page.

---

## ChatGPT

FileSure requires **both the original chat share link and Markdown file**.

### 1. Get your AI chat link

- Open this conversation.
- Click **Share** in the top-right corner.
- Select **Copy link** and paste it into the application form. genui{"citation":{"ref":"turn919695776view0"}}

### 2. Export and upload the Markdown file

1. Install [Chat2MD Chrome Extension](https://chromewebstore.google.com/detail/chat2md-%E2%80%94-save-chatgpt-ch/bngmdbdgobfoagmedlobigmfjikcadcc).
2. Open this conversation and export the complete chat as Markdown. genui{"citation":{"ref":"turn656822208view0"}}
3. Rename it `FileSure-AI-Chat.md`.
4. Verify that your messages appear in full and check for sensitive information before publishing.
5. Open [Upload to your GitHub ai-chats folder](https://github.com/yashrandom/filesure-company-search/upload/main/ai-chats).
6. Upload the file and click **Commit changes**.

I’ve prepared the GitHub folder. Browser security prevented me from exporting this conversation directly.

**You can also attach the exported `.md` file here, and I can check it and upload it to GitHub for you.**

---

## You

you can do it by yourself do all the things

---

## ChatGPT

I’ll check for an original export or share link you’ve already saved and see whether I can finish the upload from here. I’ll keep the transcript unedited, as FileSure requires.

---

## ChatGPT

::browser-complete{title="Confirmed no export is pending"}

---

## ChatGPT

I’ve checked your GitHub repository and saved files. The `ai-chats` folder is ready, but no original chat export is available.

ChatGPT’s browser security prevents me from accessing this conversation’s Share and Export controls.

**You only need to do two things:**

1. Click **Share → Copy link** and paste it here.
2. Export this conversation using [Chat2MD](https://chromewebstore.google.com/detail/chat2md-%E2%80%94-save-chatgpt-ch/bngmdbdgobfoagmedlobigmfjikcadcc) and attach the `.md` file here.

I’ll handle the remaining verification, GitHub upload and submission links myself.
