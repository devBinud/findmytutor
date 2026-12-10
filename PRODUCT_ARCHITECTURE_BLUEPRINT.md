# FindMyTutor — Comprehensive Product, Auth & Monetization Blueprint

**Document Version:** 1.0.0  
**Author:** Antigravity Strategy & Architecture  
**Target Audience:** Founder, Product Leads & Engineering Team  
**Date:** September 2026  

---

## 1. Executive Summary & Market Vision

**FindMyTutor** is a hyperlocal and online tutoring marketplace designed to solve the two biggest friction points in the Indian private tutoring market:
1. **For Parents/Students:** Trust deficit, uncertain tutor quality, and fear of financial lock-in before experiencing the teaching style.
2. **For Tutors:** High predatory commissions (20% to 50% charged monthly by legacy platforms like UrbanPro or agencies) and dry pipelines of genuine, localized student leads.


### The FindMyTutor Golden Rules
- **Rule 1 (For Students):** Every tutor offers a **Free 45-Minute Demo Class** before any financial commitment.
- **Rule 2 (For Tutors):** **0% Monthly Commission Guarantee**. Tutors keep 100% of their monthly tuition fee.
- **Rule 3 (The Monetization Engine):** Every new verified tutor receives **2 Free Student Connections** to jumpstart their tutoring business. From the **3rd connection onward**, the tutor pays a nominal platform connection fee (**₹29 only**) to unlock the direct phone and WhatsApp contact of the student.

---

## 2. The Auth Problem & Smart Resolution

### The Current Problem
```
[User clicks "Login"] ──> [Clicks "Continue with Google"] ──> [Firebase Auth Pop-up]
                                                                    │
                                                                    ▼
                                                    [Is user in database?]
                                                     ├── YES ──> Logged in
                                                     └── NO  ──> ❌ Kicked out with error:
                                                                 "No account found. Register first."
```
* **Why this hurts business:** In modern consumer applications, 80%+ of users tap "Continue with Google" assuming it will either sign them in or register them. Rejection causes drop-offs and lost leads.
* **The Root Cause:** Because you have two distinct roles (**Student/Parent** vs. **Tutor**), a generic Google Sign-In does not know which dashboard or permissions to grant if the user is new.

---

### The Recommended Smart Unified Auth Flow

```
                                [User clicks "Login" or "Sign Up"]
                                                │
                                                ▼
                                    [Continue with Google / Email]
                                                │
                                                ▼
                                    [Check Account in Database]
                                                │
                        ┌───────────────────────┴───────────────────────┐
                        │                                               │
               [Account Exists]                                 [New Google User]
                        │                                               │
                        ▼                                               ▼
              [Role-Based Auto-Route]                      [Smart 1-Step Role Selection Modal]
               ├── Student ──> Home / Search Browse         "How will you use FindMyTutor?"
               └── Tutor   ──> Tutor Dashboard                          │
                                                                        ▼
                                                   ┌────────────────────┴────────────────────┐
                                                   │                                         │
                                      [🎓 I'm a Student / Parent]               [👨‍🏫 I'm a Tutor]
                                                   │                                         │
                                                   ▼                                         ▼
                                        • Instant Account Creation             • Profile Builder (5 mins)
                                        • 100% Free Forever                    • Verification Documents
                                        • Redirect to Tutor Discovery          • 🎁 2 Free Connections Credited
                                                                               • Redirect to Tutor Dashboard
```

---

## 3. Detailed Persona Journeys

### Persona A: Student / Parent
* **Primary Goal:** Quickly find a verified, reliable teacher for Math, Physics, or Coding and book a trial class.
* **Onboarding Friction Tolerance:** Extremely low. Must be able to browse without an account and sign in with Google in under 3 seconds when booking a demo.
* **Platform Fee:** **₹0 (Always 100% Free).**

```mermaid
sequenceDiagram
    autonumber
    actor Parent as Parent / Student
    participant Web as FindMyTutor Platform
    actor Tutor as Verified Tutor

    Parent->>Web: Searches tutors by Subject, Location, and Hourly Rate
    Parent->>Web: Clicks "Book Free Demo" on Tutor Card
    Web-->>Parent: Prompts Google Sign-In (if not logged in)
    Parent->>Web: Continues with Google (Auto-assigned Role: Student)
    Parent->>Web: Selects Date & Time Slot, enters Student Grade & Phone
    Web->>Tutor: Instant SMS / WhatsApp Notification: "New Demo Requested"
    Web-->>Parent: Demo Confirmed Screen + Tutor Profile Details
```

---

### Persona B: Tutor
* **Primary Goal:** Get high-paying local & online students without paying monthly revenue cuts.
* **Onboarding Friction Tolerance:** Moderate to high (willing to fill qualifications, rates, and submit ID for verification badge).
* **Platform Fee:** **First 2 Leads Free $\rightarrow$ ₹29 per unlocked lead from 3rd onwards.**

```mermaid
sequenceDiagram
    autonumber
    actor Tutor as Tutor
    participant Web as FindMyTutor Platform
    participant Razorpay as Payment Gateway

    Tutor->>Web: Signs up & completes Tutor Profile
    Web-->>Tutor: Awards "Welcome Gift: 2 Free Student Connections"
    Note over Tutor,Web: Lead 1 & Lead 2 Arrive
    Tutor->>Web: Clicks "Accept & Unlock Contact" (Uses Free Credit 1 & 2)
    Web-->>Tutor: Instantly reveals Parent Phone & WhatsApp Link
    Note over Tutor,Web: Lead 3 Arrives (Free Credits Exhausted)
    Tutor->>Web: Clicks "Accept & Unlock Contact"
    Web-->>Tutor: Shows Paywall Modal (₹29 Connection Fee)
    Tutor->>Razorpay: Pays ₹29 via UPI / Card / NetBanking
    Razorpay-->>Web: Payment Confirmed
    Web-->>Tutor: Unlocks Student Phone, WhatsApp, and Address
```

---

## 4. The "2 Free Connections $\rightarrow$ ₹29 From 3rd" Monetization Engine

### Why This Business Model Works Like Magic

| Metric | Traditional Agencies / UrbanPro | FindMyTutor Model |
| :--- | :--- | :--- |
| **Upfront Cost to Join** | ₹1,500 - ₹5,000 subscription packages | **₹0 (Free)** |
| **Monthly Commission** | 20% to 40% of every month's tuition | **0% Monthly Cut** (Tutor keeps 100%) |
| **First Experience** | High risk, tutor pays before getting any students | **Tutor gets 2 free students first** |
| **Conversion on 3rd Lead** | Low trust | **90%+ Conversion** (Tutor already earned ₹7,000+ from first 2 free students!) |

### The Math for the Tutor
* Average Tutor Hourly Rate: **₹500 / hr**
* Average Monthly Tuition per Student: **₹3,500 to ₹5,000 / month**
* Average Student Retention: **6 to 10 months**
* **Lifetime Value (LTV) to Tutor from 1 Student:** **₹21,000 to ₹50,000**
* **FindMyTutor Platform Connection Fee:** **₹29 only**
* **Tutor ROI:** Over **1,000×** return on investment. The tutor will never hesitate to pay ₹29 for a genuine student lead.

---

## 5. Preventing Abuse & Multiple Free Accounts

To prevent malicious tutors from repeatedly creating new accounts to farm free connections:

1. **Phone Number Unique Constraint (Mandatory OTP Verification):**
   - Each tutor must verify an Indian mobile number via OTP.
   - One mobile number = exactly one tutor profile. No duplicate free connections on the same number.
2. **Aadhaar / ID Verification for "Verified Tutor" Badge:**
   - Unverified tutors do not appear in top search results.
   - Parents strongly prefer booking tutors with the green **"Verified"** badge.
3. **Device / IP Fingerprinting:**
   - Flag accounts created from identical IP/browser footprints within 24 hours.

---

## 6. Recommended UI / UX Architecture for FindMyTutor

### A. The Revamped Auth Modal / Page (`/login`)
* **Header Tabs:** `[ Log In ]` | `[ Sign Up ]`
* **Direct Google Button:** `Continue with Google` (works for both new and existing users).
* **If New User Detected:** Smooth transition into a 2-Card Selection:
  1. 🎓 **I'm a Student / Parent** — *"Find verified tutors & book free trial classes"*
  2. 👨‍🏫 **I'm a Tutor** — *"Get direct students, 0% monthly commission, first 2 leads free"*

### B. Tutor Dashboard Connection Meter
A prominent widget on the Tutor Dashboard:
```
┌────────────────────────────────────────────────────────┐
│ 🎁 Welcome Connection Credits                          │
│ [ 🟢 Free Lead 1: Used ]  [ 🟢 Free Lead 2: Active ]   │
│ 1 of 2 Free Connections Remaining                     │
│ ℹ️ From your 3rd lead, unlock contacts for just ₹29.   │
└────────────────────────────────────────────────────────┘
```

### C. The Lead Unlock Paywall Card (Lead #3+)
```
┌────────────────────────────────────────────────────────┐
│ 🔒 Unlock Student Contact Details                      │
│                                                        │
│ Student: Aarav Baruah (Class 10 - ICSE Board)          │
│ Subject: Mathematics & Physics                         │
│ Mode: Offline (Guwahati, Assam)                        │
│ Estimated Monthly Tuition: ₹4,200 / month              │
│                                                        │
│ Platform Connection Fee: ₹29 only                      │
│ [ Pay ₹29 via UPI / Card & Unlock Contact ]            │
│ 🛡️ 100% Refund Guarantee if student is unresponsive   │
└────────────────────────────────────────────────────────┘
```

---

## 7. Immediate Technical Implementation Checklist

- [ ] **Phase 1 (Auth UX):** Modify `LoginPage.jsx` to include an interactive Role Selection modal when a user authenticates via Google without an existing profile.
- [ ] **Phase 2 (Role Persistence):** Store the selected role in Firebase Auth / Firestore (`users/{uid}` with `role: 'student' | 'tutor'`).
- [ ] **Phase 3 (Dashboard Connection Tracker):** Render the connection credit status in `TutorDashboard.jsx` (`freeConnectionsUsed` out of 2).
- [ ] **Phase 4 (Monetization Modal):** Trigger the ₹29 Paywall modal on the 3rd connection attempt with simulated/live UPI checkout (Razorpay / Cashfree).

---

*This blueprint provides the complete end-to-end framework to build a trusted, highly scalable, and profitable tutoring marketplace.*
