# **AI-POWERED EMAIL THREAT DETECTION AND FORENSIC INTELLIGENCE PLATFORM**

## **Software Requirements Specification (SRS) & Product Requirements Document (PRD)**

**Version:** 1.0  
**Project Type:** Academic Prototype  
**Architecture:** Frontend \+ Modular Backend  
**Status:** Proposed / Development Ready

---

# **1\. Project Overview**

## **1.1 Purpose**

The AI-Powered Email Threat Detection and Forensic Intelligence Platform is a web-based application designed to analyze suspicious emails and identify potential phishing, spoofing, impersonation, and fraudulent activities.

The application allows users to paste the complete raw contents of an email, including headers, subject, and body, into a single input field.

The system analyzes the submitted email using email parsing, header inspection, URL analysis, and Natural Language Processing (NLP). It then generates a threat score, classification, and explanations for the detected indicators.

## **1.2 Project Goal**

To develop a simple, locally running prototype that demonstrates how traditional email analysis techniques and lightweight machine learning can be combined to identify suspicious emails and explain the reasons behind their classification.

## **1.3 Target Users**

* Students and cybersecurity learners.  
* Individuals investigating suspicious emails.  
* Users interested in understanding common email-based threats.

---

# **2\. Project Scope**

## **2.1 Features Included**

1. Accept complete raw email content through a text input field.  
2. Parse email headers, subject, sender, and body.  
3. Analyze sender information and authentication results.  
4. Extract and inspect URLs present in the email.  
5. Identify suspicious language using NLP and rule-based techniques.  
6. Generate a combined threat score.  
7. Classify emails into risk categories.  
8. Display the reasons behind the classification.  
9. Display relevant suspicious sentences or phrases.

## **2.2 Features Excluded**

The following features are outside the scope of the initial prototype:

* Direct Gmail or Outlook integration.  
* Automatic email fetching.  
* `.eml` file uploading.  
* Database and analysis history.  
* External threat intelligence APIs.  
* External IP geolocation services.  
* Automatic DNS-based SPF, DKIM, and DMARC verification.  
* Attachment malware scanning.  
* Real-time email monitoring.  
* PDF forensic report generation.  
* User authentication and account management.

These features may be considered for future development.

---

# **3\. System Architecture**

## **3.1 Architecture Overview**

The application follows a simple frontend-backend architecture with a modular email analysis engine.

### **Frontend**

**Technology:** Next.js \+ TypeScript

Responsibilities:

* Provide the email input interface.  
* Accept complete raw email content.  
* Send the email to the backend.  
* Display analysis results.  
* Present the threat score and detection explanations.

### **Backend**

**Technology:** Python \+ FastAPI

Responsibilities:

* Receive and validate email input.  
* Coordinate the analysis modules.  
* Combine the analysis results.  
* Calculate the final threat score.  
* Return structured JSON results.

### **Analysis Engine**

The analysis engine consists of five modules:

1. Email Parser  
2. Header Analyzer  
3. URL Analyzer  
4. NLP Analyzer  
5. Threat Scoring Engine

All modules will execute within the same Python backend application.

## **3.2 System Workflow**

1. User opens the web application.  
2. User pastes the complete raw email.  
3. User clicks the Analyze Email button.  
4. Frontend sends the email to the FastAPI backend.  
5. Backend validates the input.  
6. Email Parser extracts the relevant information.  
7. Header Analyzer examines sender and authentication information.  
8. URL Analyzer extracts and examines suspicious URLs.  
9. NLP Analyzer examines the email content.  
10. Threat Scoring Engine combines the findings.  
11. Backend generates a structured JSON response.  
12. Frontend displays the analysis results.

---

# **4\. Functional Requirements**

## **FR-01: Email Input**

* The system shall provide a large text area for entering raw email content.  
* The input shall support complete email content, including headers and body.  
* The system shall allow users to submit the email for analysis.  
* The system shall reject empty or invalid input with an appropriate message.

## **FR-02: Email Parsing**

* The system shall extract the From, To, Reply-To, Return-Path, Subject, Received, and other available headers.  
* The system shall extract the email body.  
* The system shall support basic MIME and multipart email parsing.  
* The system shall handle plain-text and HTML email bodies.  
* The system shall handle missing or malformed fields gracefully.

## **FR-03: Header Analysis**

* The system shall examine sender information.  
* The system shall identify differences between From and Reply-To addresses.  
* The system shall inspect Return-Path information when available.  
* The system shall examine Received headers for available routing information.  
* The system shall extract SPF, DKIM, and DMARC results from existing authentication headers.  
* The system shall identify authentication failures when explicitly reported.  
* Missing authentication information shall be displayed as unavailable rather than automatically treated as a failure.

## **FR-04: URL Analysis**

* The system shall extract URLs from the email body.  
* The system shall identify suspicious URL patterns.  
* The system shall check for IP-address-based URLs.  
* The system shall identify URL shorteners and suspicious domain structures.  
* The system shall identify potential lookalike domains using basic string-pattern checks.  
* The system shall display extracted URLs and relevant warnings.

The system shall inspect URLs without visiting or opening them.

## **FR-05: NLP-Based Content Analysis**

The system shall use a hybrid NLP approach consisting of machine learning and rule-based detection.

**Machine Learning Component:**

* TF-IDF for text feature extraction.  
* Logistic Regression for email classification.  
* A labeled phishing and legitimate email dataset for training.  
* A locally saved trained model for prediction.

**Rule-Based Component:**

* Detect urgency-related language.  
* Detect threats and account suspension warnings.  
* Identify credential requests.  
* Identify suspicious payment or invoice requests.  
* Identify common social-engineering patterns.

The NLP module shall return a classification and relevant suspicious phrases or sentences.

## **FR-06: Threat Assessment**

* The system shall combine findings from the analysis modules.  
* The system shall calculate a threat score between 0 and 100\.  
* The system shall assign a risk classification.  
* The system shall provide reasons supporting the classification.  
* The threat score shall be treated as an indicator for investigation rather than definitive proof.

## **FR-07: Results Display**

The system shall display:

* Threat score.  
* Email classification.  
* Reasons for detection.  
* Relevant suspicious sentences or phrases.  
* Available sender authentication findings.  
* Extracted suspicious URLs.

## **FR-08: Privacy**

* The application shall not maintain a database of submitted emails.  
* The application shall not intentionally store submitted email content.  
* Analysis shall take place locally.  
* No external threat intelligence service shall receive the submitted email.

---

# **5\. Threat Detection and Scoring Methodology**

## **5.1 Detection Categories**

The system shall examine the following categories:

| Category | Detection |
| ----- | ----- |
| Sender Analysis | From and Reply-To mismatches |
| Authentication | SPF, DKIM, DMARC results |
| URL Analysis | Suspicious links and domains |
| Content Analysis | Urgency, threats, credential requests |
| ML Classification | Phishing or legitimate prediction |

## **5.2 Initial Threat Scoring Model**

The following weights are proposed for the initial prototype and should be calibrated through testing.

| Detection Category | Maximum Points |
| ----- | ----- |
| Header and sender indicators | 25 |
| URL indicators | 25 |
| Rule-based content analysis | 20 |
| Machine learning prediction | 15 |
| Additional independent indicators | 15 |
| **Maximum** | **100** |

The scoring engine shall avoid repeatedly counting the same underlying indicator. Missing information shall not automatically increase the score.

## **5.3 Risk Classification**

| Score | Classification |
| ----- | ----- |
| 0–29 | Low Risk |
| 30–59 | Suspicious |
| 60–100 | Likely Phishing |

The thresholds are initial prototype values and may be adjusted based on testing.

If the email cannot be parsed or does not contain sufficient usable information, the system shall return an insufficient-evidence or analysis-error state rather than presenting an unsupported verdict.

---

# **6\. Technology Stack**

| Component | Technology |
| ----- | ----- |
| Frontend | Next.js |
| Programming Language | TypeScript |
| UI Styling | Tailwind CSS |
| Backend | Python |
| Backend Framework | FastAPI |
| Email Parsing | Python email library |
| URL Analysis | urllib.parse and Python standard libraries |
| NLP | Scikit-learn |
| Feature Extraction | TF-IDF |
| ML Algorithm | Logistic Regression |
| Data Processing | Pandas |
| Model Storage | Local Pickle/Joblib file |
| Database | Not required |

---

# **7\. User Interface Requirements**

## **7.1 Email Input Page**

The main page shall contain:

* Application name and description.  
* Large text area for pasting raw email content.  
* Analyze Email button.  
* Clear Input option.  
* Basic input validation.

## **7.2 Results Page**

The results page shall contain:

**A. Threat Assessment**

* Threat score out of 100\.  
* Risk classification.

**B. Detection Reasons**

* List of suspicious indicators.  
* Short explanations for each finding.

**C. Evidence**

* Relevant suspicious email sentences or phrases.  
* Associated detection reasons.

**D. Additional Findings**

* Available sender authentication results.  
* Extracted URLs and warnings.

The results interface shall remain simple and easy to understand for users without cybersecurity knowledge.

---

# **8\. API Requirements**

## **8.1 Email Analysis Endpoint**

**Endpoint:** `POST /analyze`

**Request:**

```
{
  "raw_email": "From: example@company.com\nSubject: Account Verification\n..."
}
```

**Response:**

```
{
  "score": 78,
  "classification": "Likely Phishing",
  "findings": [
    {
      "category": "Header Analysis",
      "reason": "Reply-To address differs from sender address",
      "severity": "High",
      "evidence": "Reply-To: verify@unknown.com"
    },
    {
      "category": "Content Analysis",
      "reason": "Urgent account verification language detected",
      "severity": "Medium",
      "evidence": "Verify your password immediately."
    }
  ],
  "authentication": {
    "spf": "Fail",
    "dkim": "Pass",
    "dmarc": "Unavailable"
  },
  "urls": [
    {
      "url": "https://example.com/verify",
      "suspicious": true,
      "reason": "Suspicious URL pattern"
    }
  ]
}
```

*The response above is illustrative. Authentication values must come from the actual input headers, not hardcoded values.*

## **8.2 Error Handling**

The backend shall return appropriate error responses for:

* Empty input.  
* Invalid email content.  
* Parsing failures.  
* Missing model files.  
* Unexpected analysis errors.

---

# **9\. Non-Functional Requirements**

## **9.1 Performance**

* Analysis should complete within a reasonable time for normal-sized emails.  
* The application should avoid unnecessary processing.  
* The ML model should load once when the backend starts rather than being reloaded for every request.

## **9.2 Usability**

* The interface should be simple and responsive.  
* Results should be understandable without technical expertise.  
* Error messages should clearly explain what went wrong.

## **9.3 Reliability**

* Missing headers should not crash the application.  
* Malformed emails should be handled gracefully.  
* Individual analysis modules should return usable results even when some information is unavailable.

## **9.4 Security and Privacy**

* Submitted email content shall be processed locally.  
* Email content shall not be written to persistent logs.  
* The application shall not automatically visit extracted URLs.  
* User-submitted content shall be displayed safely without executing embedded HTML or scripts.  
* Input size limits shall be implemented.

---

# **10\. Proposed Project Structure**

```
email-threat-platform/
│
├── frontend/
│   ├── app/
│   │   ├── page.tsx
│   │   ├── results/
│   │   └── layout.tsx
│   │
│   ├── components/
│   │   ├── EmailInput.tsx
│   │   ├── ThreatScore.tsx
│   │   └── Findings.tsx
│   │
│   └── package.json
│
├── backend/
│   ├── main.py
│   ├── email_parser.py
│   ├── header_analyzer.py
│   ├── url_analyzer.py
│   ├── nlp_analyzer.py
│   ├── threat_scorer.py
│   │
│   ├── models/
│   │   └── phishing_model.pkl
│   │
│   └── requirements.txt
│
└── README.md
```

---

# **11\. Development Plan**

The prototype shall be developed in the following stages.

| Phase | Development Activity |
| ----- | ----- |
| Phase 1 | Set up Next.js and FastAPI projects |
| Phase 2 | Implement raw email input and parsing |
| Phase 3 | Implement header analysis |
| Phase 4 | Implement URL extraction and analysis |
| Phase 5 | Prepare dataset and train the NLP model |
| Phase 6 | Implement rule-based NLP detection |
| Phase 7 | Implement threat scoring and classification |
| Phase 8 | Connect frontend and backend |
| Phase 9 | Build the results interface |
| Phase 10 | Test with legitimate, phishing, and malformed emails |

---

# **12\. Testing Requirements**

The application shall be tested using different email scenarios.

1. Legitimate email with normal headers and content.  
2. Phishing email containing urgent language.  
3. Email with a suspicious Reply-To address.  
4. Email containing suspicious URLs.  
5. Email with SPF or DKIM authentication failures.  
6. Email requesting passwords or financial information.  
7. Email with incomplete or missing headers.  
8. Malformed email input.

Testing shall verify that the system produces appropriate findings and does not incorrectly interpret missing information as a confirmed security failure.

---

# **13\. Acceptance Criteria**

The prototype shall be considered complete when:

1. Users can paste complete raw email content into the application.  
2. The backend successfully parses the submitted email.  
3. Header analysis identifies relevant sender and authentication indicators.  
4. URL analysis extracts and inspects available links.  
5. The NLP module performs ML-based and rule-based analysis.  
6. The scoring engine generates a score and classification.  
7. The application displays reasons supporting its findings.  
8. Relevant suspicious sentences can be identified.  
9. The frontend and backend communicate successfully.  
10. The application works locally without requiring external services or a database.

---

# **14\. Future Enhancements**

The following features may be considered after completing the prototype:

* `.eml` file uploading.  
* Gmail and Outlook integration.  
* VirusTotal threat intelligence integration.  
* IP geolocation and network information.  
* Attachment analysis.  
* Analysis history and database support.  
* PDF forensic report generation.  
* Advanced transformer-based NLP.  
* More sophisticated domain impersonation detection.

---

# **15\. Conclusion**

The proposed system provides a simple yet modular approach to email threat detection and investigation.

By combining email header analysis, URL inspection, rule-based detection, and lightweight machine learning, the platform will identify potential email threats and provide understandable explanations for its findings.

The initial prototype focuses on local processing, minimal infrastructure, explainable detection, and a user-friendly interface. Its modular design also allows additional cybersecurity and forensic capabilities to be introduced in future versions.

