# SilaiAI — AI-Powered Smart Tailoring & Fabric Intelligence Platform

**Document:** `plan.md`  
**Project type:** Full-stack AI-powered startup application  
**Development approach:** AI-assisted, modular, milestone-based development  
**Supported languages:** English, Hindi and Marathi  
**Target market:** Indian customers, independent tailors, boutiques and small garment businesses

---

## 1. Project Vision

SilaiAI is a multilingual tailoring marketplace and business management platform that connects customers with nearby tailors, enables personalized garment designing, optimizes fabric utilization and helps tailoring businesses manage their daily operations.

The platform combines five major technologies.

- Generative AI
- Deep learning and computer vision
- Computational geometry and optimization algorithms
- Relational database management
- Full-stack web development

The primary goal is to make customized clothing as convenient to order as products on an e-commerce website while helping tailors digitize their businesses and reduce fabric wastage.

### Core differentiator

A customer should be able to open the website and speak naturally in their preferred language.

> मुझे दिवाली के लिए एक मरून रंग का कुर्ता सिलवाना है। मेरा बजट 1500 रुपये है।

Or in Marathi:

> मला लग्नासाठी निळ्या रंगाचा ब्लाउज शिवायचा आहे.

SilaiAI converts the request into structured garment preferences, suggests suitable designs, finds relevant tailors, provides an estimated price and guides the customer through booking.

The tailor receives a structured order containing the customer's approved preferences, measurements, design references and delivery requirements.

---

## 2. Product Structure

Build SilaiAI as a multi-vendor platform where every registered tailor also receives an individual digital storefront.

This supports both a centralized marketplace and independent tailoring businesses.

### User roles

| Role | Responsibilities |
|---|---|
| Guest | Explore designs, browse tailors and try limited AI features |
| Customer | Create designs, book services, manage measurements and track orders |
| Tailor | Manage bookings, customers, measurements, inventory and cutting layouts |
| Boutique Owner | Manage staff, branches, orders and business analytics |
| Staff Member | Handle assigned tailoring tasks with restricted permissions |
| Administrator | Manage verification, disputes, platform analytics and moderation |

### Application modules

```text
                         SilaiAI
                            │
          ┌─────────────────┼─────────────────┐
          │                 │                 │
      Customer App      Tailor Portal     Admin Portal
          │                 │                 │
      AI Designer       Order Manager     Verification
      Marketplace       Fabric Optimizer  Moderation
      Voice Assistant   Inventory         Analytics
      Measurements      Accounting        Disputes
      Order Tracking    Staff Manager     Platform Settings
          │                 │                 │
          └─────────────────┼─────────────────┘
                            │
                    Shared AI Services
                            │
                  PostgreSQL Database
```

---

# 3. Customer Website

The customer website must be designed for people with different levels of technical literacy, including customers who prefer speaking over typing.

Use a mobile-first, visually guided interface.

## 3.1 Homepage

The homepage should immediately communicate what the application does.

### Navigation

- SilaiAI logo
- Find a Tailor
- Design with AI
- Explore Designs
- How It Works
- Become a Tailor
- Language selector
- Login / Register
- Voice assistant

### Hero section

**Headline**

> Your imagination. Your measurements. Your perfect outfit.

**Supporting text**

> Discover local tailors, design personalized outfits and manage your stitching orders in your own language.

### Primary actions

- Design My Outfit
- Find Nearby Tailors
- Speak with SilaiAI

### Homepage sections

1. AI-powered outfit designer
2. Popular garment categories
3. Nearby tailors
4. Trending designs
5. Occasion-based recommendations
6. How SilaiAI works
7. Fabric-saving demonstration
8. Verified customer reviews
9. Become a tailoring partner
10. Frequently asked questions

Use genuine database-backed information. Development sample data must be clearly identified as demo content.

---

## 3.2 Multilingual Experience

Support three languages throughout the customer and tailor applications.

| Language | Locale |
|---|---|
| English | `en-IN` |
| Hindi | `hi-IN` |
| Marathi | `mr-IN` |

### Requirements

- Ask for language preference during first visit.
- Allow instant language switching.
- Remember the selected language.
- Translate navigation, forms, notifications and validation messages.
- Provide localized AI responses.
- Support Devanagari fonts.
- Support mixed-language input such as Hinglish and Marathi-English.
- Preserve entered information when switching languages.
- Display prices in Indian rupees.
- Support centimetres and inches.

### Example interface translations

| English | Hindi | Marathi |
|---|---|---|
| Find a Tailor | दर्जी खोजें | शिंपी शोधा |
| My Orders | मेरे ऑर्डर | माझ्या ऑर्डर्स |
| Measurements | माप | मापे |
| Book Appointment | अपॉइंटमेंट बुक करें | अपॉइंटमेंट बुक करा |
| Speak Now | अभी बोलें | आता बोला |
| Track Order | ऑर्डर ट्रैक करें | ऑर्डरचा मागोवा घ्या |

Use reviewed translation files for permanent website content. Use generative AI for conversational and dynamic content.

---

## 3.3 Silai Voice — Multilingual Voice Assistant

**Priority:** Essential

Introduce a floating microphone button accessible throughout the website.

### Voice capabilities

- Speech-to-text
- Text-to-speech
- Natural language navigation
- Voice-based garment selection
- Voice-based appointment booking
- Order status enquiries
- Measurement entry
- Price enquiries
- Voice-assisted form filling
- Language switching

### Example conversation

**Customer**

> मुझे एक शादी के लिए ब्लाउज सिलवाना है।

**Assistant**

> आपको किस प्रकार की नेकलाइन पसंद है?

Display visual options alongside the spoken response.

- Round neck
- V-neck
- Boat neck
- Square neck
- Show more designs

The customer can respond by speaking or selecting an option.

### Processing flow

```text
Microphone Input
       ↓
Speech Recognition
       ↓
Language and Intent Detection
       ↓
LLM Structured Information Extraction
       ↓
Backend Validation
       ↓
Customer Confirmation
       ↓
Authorized Application Action
       ↓
Text and Voice Response
```

### Voice accessibility requirements

- Push-to-talk recording
- Animated listening indicator
- Editable transcript
- Repeat response button
- Stop speaking button
- Adjustable speech speed
- Text fallback
- Clear microphone permission controls

Voice commands must display a confirmation screen before creating orders, accepting quotes, changing measurements or initiating payments.

Avoid retaining raw voice recordings by default.

---

## 3.4 AI Fashion Designer

**Priority:** Essential

Allow customers to create garment concepts using text, voice, photographs and selectable visual preferences.

### Input methods

- Describe an outfit
- Upload a reference image
- Choose a predefined design
- Modify an existing design
- Speak in a supported language

### Supported garment categories

- Kurtis
- Kurtas
- Blouses
- Shirts
- Trousers
- Salwar suits
- Dresses
- Lehengas
- Children's clothing
- Alteration services

Launch detailed customization with kurtis, blouses and shirts. Expand other categories after validating the core workflow.

### Customization options

- Fabric
- Colour
- Neckline
- Sleeve length
- Fit
- Garment length
- Collar
- Embroidery
- Pockets
- Buttons
- Occasion
- Budget

### AI output

- Generated outfit concept image
- Structured design specifications
- Fabric suggestions
- Preliminary fabric requirement
- Estimated stitching price range
- Suggested tailors
- Design alternatives

### Example structured design

```json
{
  "garment": "kurti",
  "occasion": "festival",
  "colour": "maroon",
  "fabric": "cotton",
  "neckline": "boat",
  "sleeves": "three_quarter",
  "fit": "regular",
  "budget_inr": 1500,
  "language": "hi-IN"
}
```

The AI-generated image is a design reference. The tailor confirms construction feasibility, fabric requirements and final pricing.

---

## 3.5 AI Design Remix

**Priority:** Advanced

Customers can combine features from multiple reference images.

### Example

- Neckline from design A
- Sleeves from design B
- Colour from design C
- Embroidery placement from design D

The AI generates a new concept based on selected characteristics.

### Additional features

- Side-by-side comparison
- Design version history
- Undo and redo
- Save to wardrobe
- Shareable design links
- Tailor feedback on feasibility

This feature provides a strong visual demonstration for hackathons.

---

## 3.6 Find Nearby Tailors

Customers discover tailors based on location, garment specialization and availability.

### Search filters

- Distance
- Price range
- Garment category
- Customer ratings
- Delivery date
- Languages spoken
- Home measurement availability
- Pickup and delivery
- Express stitching
- Alteration services

### Tailor profile

Each tailor receives a public storefront.

```text
silai.example/tailor/{shop-slug}
```

Display:

- Shop name and logo
- Verification status
- Portfolio
- Services
- Starting prices
- Available appointments
- Languages spoken
- Customer reviews
- Approximate location
- Delivery options
- Book appointment button

### Recommendation algorithm

Apply eligibility filters before ranking tailors.

| Factor | Initial weight |
|---|---:|
| Garment specialization | 30% |
| Availability | 25% |
| Customer ratings | 20% |
| Distance | 15% |
| Budget compatibility | 10% |

Normalize each factor between zero and one. Provide an explanation for each recommendation and allow customers to change sorting preferences.

---

## 3.7 Digital Measurement Passport

**Priority:** Essential

Create a reusable, private digital measurement profile.

Customers should avoid repeatedly providing the same measurements for every order.

### Features

- Multiple measurement profiles
- Family member profiles
- Garment-specific measurements
- Guided measurement illustrations
- Inches and centimetres conversion
- Measurement history
- Tailor-approved measurements
- Measurement update reminders
- Temporary sharing with selected tailors

### Measurement fields

- Shoulder
- Chest
- Waist
- Hip
- Sleeve length
- Neck
- Garment length
- Armhole
- Inseam
- Additional garment-specific fields

### Privacy requirements

- Measurements are private by default.
- Customers explicitly authorize sharing.
- Tailors access only measurements required for relevant orders.
- Store measurement versions to preserve previous orders.
- Encrypt sensitive measurement data.
- Provide deletion and access-revocation controls.
- Avoid requiring body photographs.

### Advanced feature — Fit Memory

After delivery, customers can provide structured fit feedback.

```text
Shoulder       Perfect
Sleeves        Slightly long
Waist          Comfortable
Length         Too long
```

Use this feedback to suggest changes for the next order. Require explicit approval before updating confirmed measurements.

---

## 3.8 Smart Booking and Order Tracking

### Customer workflow

```text
Select Design
      ↓
Choose Tailor
      ↓
Share Measurements
      ↓
Select Fabric Source
      ↓
Choose Delivery Requirement
      ↓
Request Quotation
      ↓
Tailor Confirms Price and Date
      ↓
Customer Accepts Quote
      ↓
Payment or Pay at Shop
      ↓
Stitching Begins
      ↓
Trial and Alterations
      ↓
Delivery
      ↓
Review and Fit Feedback
```

### Order statuses

```text
DRAFT
QUOTE_REQUESTED
QUOTED
CONFIRMED
MEASUREMENT_PENDING
FABRIC_RECEIVED
CUTTING
STITCHING
QUALITY_CHECK
TRIAL_READY
ALTERATION
READY_FOR_DELIVERY
DELIVERED
COMPLETED
CANCELLED
```

Implement valid state transitions on the backend. Allow applicable steps such as trial and alteration to be skipped.

Maintain an immutable order status history.

---

# 4. Unique Customer Features

## 4.1 Occasion Planner

Customers enter an upcoming event and receive outfit suggestions with a preparation timeline.

Example:

```text
Occasion           Wedding
Event date         20 February
Garments needed    3
Budget             ₹8,000

Suggested milestones

Design approval    25 January
Measurements       28 January
First trial        10 February
Alterations        14 February
Final delivery     17 February
```

Calculate dates using actual tailor availability, estimated workload and configurable delivery buffers.

---

## 4.2 Family Wardrobe

Allow customers to manage multiple family profiles under one account.

- Separate measurements
- Individual preferences
- Previous orders
- Saved designs
- Upcoming occasions
- Group orders
- Coordinated outfit recommendations

Require appropriate permission before storing another person's information.

---

## 4.3 Fabric-to-Design Intelligence

Customers upload a photograph of fabric they already own and enter its available length and width.

The application:

1. Predicts possible fabric categories.
2. Identifies dominant colours and visible patterns.
3. Asks the customer to confirm uncertain predictions.
4. Checks available dimensions against garment templates.
5. Suggests suitable designs.
6. Recommends alternative uses for remaining fabric.

---

## 4.4 Old Clothes Transformation

Customers upload existing garments and receive creative redesign concepts.

| Existing garment | Possible transformation |
|---|---|
| Old saree | Kurti, skirt or decorative accessories |
| Oversized shirt | Casual shirt or reusable bag |
| Leftover blouse fabric | Matching hair accessories |
| Old dupatta | Shrug or decorative garment panel |
| Denim jeans | Tote bag or pouch |

Tailors can register as upcycling specialists and accept transformation orders.

---

## 4.5 Design Voting Room

Customers can share a private link with friends and family to vote on shortlisted designs.

Features include:

- Private voting links
- Anonymous voting option
- Design comparisons
- Comments
- Link expiration
- Final design selection

Shared pages must exclude measurements, addresses and private order information.

---

## 4.6 Digital Clothing Passport

Generate a QR code for each completed garment.

The customer can scan it to retrieve authorized information about:

- Original design
- Fabric information
- Stitching date
- Care instructions
- Tailor details
- Alteration history
- Reorder options
- Matching accessory suggestions

The QR code contains an opaque identifier. Private information remains behind authentication.

---

## 4.7 Repeat My Favourite Outfit

Customers select a previously completed garment and request a new version.

They can change:

- Colour
- Fabric
- Sleeve type
- Fit preference
- Neckline
- Quantity

Reuse the previous approved specifications and request confirmation of current measurements.

---

## 4.8 Smart Budget Designer

Customers enter their maximum budget.

The platform recommends designs using actual tailor service prices, available materials and optional customizations.

The AI explains how removing or changing specific design elements affects the estimated price.

---

# 5. Tailor and Boutique Dashboard

## 5.1 Dashboard Overview

```text
┌────────────────────────────────────────────────┐
│ Good Morning, Sanika Boutique                   │
├────────────┬────────────┬───────────┬───────────┤
│ New Orders │ In Progress│ Due Today │ Revenue   │
│     12     │     28     │     6     │ ₹42,500   │
├────────────┴────────────┴───────────┴───────────┤
│                                                │
│        Weekly Order & Revenue Chart            │
│                                                │
├──────────────────────┬─────────────────────────┤
│ Upcoming Deliveries  │ Fabric Saving Insights  │
│ Pending Trials       │ Low Stock Alerts        │
│ Customer Requests    │ Workload Forecast       │
└──────────────────────┴─────────────────────────┘
```

All figures shown above are illustrative.

### Dashboard modules

- Orders
- Customers
- Measurements
- Appointments
- Fabric inventory
- Fabric optimizer
- Staff management
- Business analytics
- Quotations
- Payments
- Digital storefront
- AI assistant

---

## 5.2 Digital Khata

Provide a simplified business ledger designed for local tailoring businesses.

### Features

- Customer balances
- Advance payments
- Pending payments
- Daily income
- Expenses
- Fabric purchases
- Payment history
- Digital receipts
- Monthly profit summaries
- CSV and PDF exports

### Voice-based entry

> राहुल ने शर्ट सिलाई के लिए पांच सौ रुपये एडवांस दिए।

The assistant extracts the customer, amount and purpose, presents a confirmation and records the transaction after approval.

Use database transactions and immutable ledger entries. Correct mistakes through reversing entries.

---

## 5.3 Smart Workload Planner

Prevent missed delivery commitments by calculating available production capacity.

### Inputs

- Number of employees
- Working hours
- Garment complexity
- Existing orders
- Holidays
- Expected alterations
- Delivery deadlines

### Outputs

- Earliest available delivery date
- Daily workload
- Potentially delayed orders
- Suggested task distribution
- Available express booking slots

Begin with deterministic scheduling and introduce trained delivery-time prediction after sufficient historical data exists.

---

# 6. Core Innovation — AI Fabric Optimizer

This is the flagship technical feature of SilaiAI.

The optimizer calculates a fabric cutting arrangement that attempts to minimize unused material while respecting garment construction constraints.

## 6.1 Inputs

- Fabric length
- Fabric width
- Garment pattern dimensions
- Number of pieces
- Seam allowances
- Allowed rotations
- Grain direction
- Fold requirements
- Printed pattern direction
- Defective fabric regions
- Minimum spacing

## 6.2 Visualization

```text
Traditional Layout

┌──────────────────────────────────┐
│ ┌─────────────┐  ┌──────────┐    │
│ │             │  │          │    │
│ │ Front Panel │  │  Sleeve  │    │
│ │             │  └──────────┘    │
│ └─────────────┘                  │
│                                  │
│ ┌─────────────┐                  │
│ │ Back Panel  │     UNUSED       │
│ └─────────────┘                  │
└──────────────────────────────────┘

Optimized Layout

┌──────────────────────────────────┐
│ ┌─────────────┐ ┌─────────────┐  │
│ │ Front Panel │ │ Back Panel  │  │
│ └─────────────┘ └─────────────┘  │
│ ┌──────────┐ ┌──────────┐ ┌───┐  │
│ │ Sleeve 1 │ │ Sleeve 2 │ │ C │  │
│ └──────────┘ └──────────┘ └───┘  │
│        Reusable Remnant          │
└──────────────────────────────────┘
```

## 6.3 Algorithms

Implement the optimizer in three stages.

| Stage | Algorithm | Purpose |
|---|---|---|
| 1 | First Fit Decreasing | Establish baseline |
| 2 | MaxRects | Improve rectangular packing |
| 3 | Polygon nesting with heuristic search | Handle irregular garment templates |

Use Python, Shapely and numerical geometry utilities.

The initial release supports rectangular pattern envelopes. Advanced versions introduce tailor-approved polygon templates.

### Optimization objectives

1. Place all required pieces without overlap.
2. Respect fabric boundaries and orientation restrictions.
3. Minimize consumed fabric length.
4. Prefer larger reusable leftover regions.
5. Minimize unnecessary fragmentation.

### Calculations

```text
Fabric Area = Fabric Length × Fabric Width

Utilization Percentage =
    Total Pattern Area / Consumed Fabric Area × 100

Length Savings Percentage =
    (Baseline Length - Optimized Length)
    / Baseline Length × 100
```

Compare both algorithms using identical inputs and constraints.

### Output

- Interactive cutting layout
- Piece dimensions
- Fabric utilization percentage
- Estimated savings
- Remaining usable fabric
- Algorithm execution time
- Printable SVG or PDF layout
- Manual repositioning
- Layout version history

Every proposed layout must pass an independent geometry validator. Display an explicit failure when pieces cannot fit.

Require tailor approval before using any layout for actual cutting. Production-scale exports require scale verification.

---

# 7. Neural Network and Machine Learning Modules

The project must include at least one genuinely trained or fine-tuned neural network with reproducible evaluation.

## 7.1 Fabric Classification Model

**Priority:** Essential

### Objective

Predict the likely fabric category from a photograph.

### Initial candidate classes

- Cotton
- Denim
- Silk
- Wool
- Polyester
- Linen

Finalize the supported classes after auditing available labeled images. Visually similar materials and blends should support an uncertain result.

### Technology

- Python
- PyTorch
- MobileNetV3 or EfficientNet-B0
- Transfer learning
- OpenCV
- Google Colab

### Training pipeline

```text
Collect Licensed Fabric Images
            ↓
Clean and Deduplicate Dataset
            ↓
Group Images by Fabric Sample
            ↓
Training / Validation / Test Split
            ↓
Image Augmentation
            ↓
Fine-Tune Pretrained CNN
            ↓
Evaluate Model
            ↓
Export Model
            ↓
Deploy Inference API
```

### Dataset strategy

Investigate licensed textile datasets and collect original fabric photographs from participating tailors.

Use an initial target of 200–500 distinct images per supported category where feasible. Do not treat that target as a guarantee of sufficient model quality.

Split images by physical fabric sample to prevent related photographs appearing in both training and testing.

### Evaluation

- Accuracy
- Precision
- Recall
- Macro F1-score
- Confusion matrix
- Inference latency
- Low-confidence rejection rate

Choose the uncertainty threshold using validation data. Allow manual correction for every prediction.

### Example response

```json
{
  "predicted_class": "cotton",
  "confidence": 0.81,
  "alternatives": [
    "linen",
    "polyester"
  ],
  "requires_confirmation": true,
  "model_version": "fabric-v1"
}
```

Model predictions are preliminary visual suggestions. Fabric composition must be confirmed by the customer or tailor.

---

## 7.2 Fabric Remnant Segmentation

**Priority:** Advanced

Train a segmentation model to identify the boundaries of leftover fabric pieces.

### Approach

- Photograph fabric against a contrasting background.
- Include a known-size reference marker.
- Detect the marker and correct perspective.
- Segment the fabric using U-Net or a fine-tuned segmentation model.
- Convert pixel boundaries into approximate physical dimensions.
- Generate polygon coordinates.
- Pass confirmed dimensions to the optimizer.

Evaluate segmentation using Intersection over Union and physical measurement error.

Require manual measurements when calibration fails.

---

## 7.3 Stitching Time Prediction

**Priority:** Advanced

Predict the approximate time required to complete an order.

### Input features

- Garment type
- Number of pieces
- Design complexity
- Embroidery requirements
- Tailor workload
- Staff availability
- Historical completion time

Compare:

- Historical median
- Linear regression
- Gradient boosting
- Feedforward neural network

Deploy the model with the best validated performance.

Use mean absolute error and late-delivery prediction performance as evaluation metrics.

---

## 7.4 Personalized Design Recommendation

Use visual and text embeddings to recommend suitable garment designs based on:

- Saved designs
- Previous purchases
- Preferred colours
- Occasion
- Fabric
- Budget
- Explicit customer preferences

Store embeddings in PostgreSQL using pgvector.

Begin with content-based recommendations. Add behavioral models only after collecting sufficient consented interactions.

---

# 8. Generative AI Architecture

## 8.1 AI capabilities

| Feature | AI responsibility |
|---|---|
| Fashion Designer | Generate personalized garment concepts |
| Voice Assistant | Understand multilingual requests |
| Design Remix | Combine selected design characteristics |
| Tailor Assistant | Summarize orders and business information |
| Fabric Advisor | Explain suitable fabric options |
| Upcycling Assistant | Generate reuse suggestions |
| Customer Support | Answer questions using approved information |
| Design Interpreter | Convert natural language into specifications |
| Translation | Translate dynamic content |
| Style Recommendation | Explain recommended designs |

## 8.2 Retrieval-Augmented Generation

Create a curated tailoring knowledge base containing:

- Fabric properties
- Garment terminology
- Measurement instructions
- Care instructions
- Tailoring techniques
- Frequently asked questions
- Boutique-specific policies
- Service catalogues

```text
Customer Question
        ↓
Generate Query Embedding
        ↓
Search Relevant Knowledge
        ↓
Retrieve Authorized Context
        ↓
Generate Grounded Response
        ↓
Display Supporting References
```

Use pgvector for retrieval.

Private customer records must be retrieved through authorized backend services. Keep public knowledge and boutique-specific knowledge separately scoped.

## 8.3 AI implementation rules

- Use a provider abstraction for text, image and speech services.
- Default to Gemini for text generation, using a configurable supported model.
- Use an image-generation provider for garment concepts.
- Use a configurable cloud speech service supporting the three selected languages.
- Verify language and voice availability during integration.
- Validate structured responses using Pydantic.
- Never allow the LLM to execute arbitrary SQL.
- Calculate prices and inventory using backend logic.
- Require explicit confirmation for consequential actions.
- Limit AI requests per user.
- Track latency, cost and failures.
- Fall back to manual forms and existing designs when AI is unavailable.

---

# 9. Technology Stack

| Layer | Selected technology |
|---|---|
| Frontend | Next.js App Router |
| Programming language | TypeScript |
| Styling | Tailwind CSS |
| Component library | shadcn/ui |
| UI icons | Lucide React |
| Animation | Motion |
| Forms | React Hook Form + Zod |
| Internationalization | next-intl |
| Server state | TanStack Query |
| Charts | Recharts |
| Fabric visualization | React Konva |
| Backend | Python FastAPI |
| ORM | SQLAlchemy |
| Database migrations | Alembic |
| Database | PostgreSQL |
| Spatial queries | PostGIS |
| Vector search | pgvector |
| Neural networks | PyTorch |
| Computer vision | OpenCV |
| Geometry processing | Shapely |
| Machine learning | Scikit-learn |
| Generative AI | Gemini API through provider adapter |
| Background jobs | Celery + Redis |
| File storage | S3-compatible object storage |
| Authentication | Managed authentication with JWT verification |
| Maps | Leaflet with a configured tile provider |
| Payments | Razorpay test integration |
| Unit testing | Pytest + Vitest |
| End-to-end testing | Playwright |
| Containerization | Docker |
| CI/CD | GitHub Actions |
| Frontend hosting | Vercel |
| Backend hosting | Render |
| Database hosting | Neon PostgreSQL |

Use compatible stable package versions, lock dependencies and verify hosting support for required database extensions before deployment.

---

# 10. Database Design

## 10.1 Core entities

| Table | Purpose |
|---|---|
| `users` | User accounts and authentication references |
| `user_preferences` | Language, theme and accessibility preferences |
| `addresses` | Customer addresses |
| `shops` | Tailor and boutique businesses |
| `shop_members` | Staff membership and permissions |
| `shop_services` | Services and starting prices |
| `shop_portfolios` | Tailor design photographs |
| `availability_slots` | Appointment availability |
| `measurement_profiles` | Customer and family profiles |
| `measurement_versions` | Historical measurement snapshots |
| `measurement_shares` | Access permissions |
| `designs` | Saved garment concepts |
| `design_versions` | Design modification history |
| `design_votes` | Shared design feedback |
| `appointments` | Customer appointments |
| `orders` | Main order records |
| `order_items` | Individual garments |
| `order_status_history` | Order progress |
| `quotations` | Tailor pricing proposals |
| `payments` | Payment records |
| `ledger_entries` | Business accounting records |
| `fabric_inventory` | Fabric stock |
| `inventory_movements` | Stock transaction history |
| `fabric_remnants` | Reusable leftover pieces |
| `pattern_templates` | Approved pattern geometry |
| `cutting_layouts` | Optimization results |
| `reviews` | Verified customer feedback |
| `notifications` | User notifications |
| `knowledge_documents` | AI knowledge sources |
| `knowledge_chunks` | Searchable text and embeddings |
| `ai_requests` | AI usage and model metadata |
| `model_predictions` | Prediction history and feedback |
| `audit_logs` | Sensitive action history |

## 10.2 Simplified ER diagram

```mermaid
erDiagram
    USERS ||--o{ ADDRESSES : owns
    USERS ||--o{ MEASUREMENT_PROFILES : manages
    MEASUREMENT_PROFILES ||--o{ MEASUREMENT_VERSIONS : contains
    USERS ||--o{ DESIGNS : creates
    DESIGNS ||--o{ DESIGN_VERSIONS : contains
    USERS ||--o{ ORDERS : places
    USERS ||--o{ SHOP_MEMBERS : joins
    SHOPS ||--o{ SHOP_MEMBERS : employs
    SHOPS ||--o{ SHOP_SERVICES : offers
    SHOPS ||--o{ ORDERS : receives
    SHOPS ||--o{ FABRIC_INVENTORY : owns
    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS ||--o{ QUOTATIONS : receives
    ORDERS ||--o{ PAYMENTS : receives
    ORDERS ||--o{ ORDER_STATUS_HISTORY : tracks
    ORDER_ITEMS }o--o| DESIGN_VERSIONS : references
    ORDER_ITEMS }o--o| MEASUREMENT_VERSIONS : uses
    FABRIC_INVENTORY ||--o{ FABRIC_REMNANTS : produces
    SHOPS ||--o{ CUTTING_LAYOUTS : generates
```

## 10.3 DBMS concepts to demonstrate

- Third Normal Form
- Primary and foreign keys
- Many-to-many relationships
- ACID transactions
- Row-level locking
- Composite indexes
- Database views
- Window functions
- Aggregate queries
- Spatial indexing
- Vector indexing
- Transaction isolation
- Query execution analysis
- Database migrations
- Audit history

### Important database rules

- Use UUID primary keys.
- Store money as integer paise.
- Store measurements in a canonical millimetre representation.
- Store timestamps in UTC.
- Display local dates using Indian Standard Time.
- Scope business records by shop.
- Prevent duplicate payment processing.
- Prevent concurrent double booking of appointments.
- Prevent inventory quantities from becoming negative.
- Preserve accepted quotation and measurement snapshots.
- Derive financial totals from confirmed transactions.

---

# 11. Backend API Design

Use versioned REST APIs under `/api/v1`.

### Authentication and users

```http
GET    /api/v1/me
PATCH  /api/v1/me
PATCH  /api/v1/me/preferences
DELETE /api/v1/me
```

### Marketplace

```http
GET    /api/v1/shops
GET    /api/v1/shops/{slug}
POST   /api/v1/shops
GET    /api/v1/shops/{id}/services
GET    /api/v1/shops/{id}/availability
GET    /api/v1/shops/recommendations
```

### Designs and AI

```http
POST   /api/v1/ai/design
POST   /api/v1/ai/design-remix
POST   /api/v1/ai/assistant
POST   /api/v1/ai/transcribe
POST   /api/v1/ai/synthesize
POST   /api/v1/ai/fabric-classify
POST   /api/v1/ai/upcycle
GET    /api/v1/designs
POST   /api/v1/designs
GET    /api/v1/designs/{id}
```

### Measurements

```http
GET    /api/v1/measurements
POST   /api/v1/measurements
POST   /api/v1/measurements/{id}/versions
POST   /api/v1/measurements/{id}/share
DELETE /api/v1/measurements/{id}/share/{shareId}
```

### Orders

```http
POST   /api/v1/orders
GET    /api/v1/orders
GET    /api/v1/orders/{id}
POST   /api/v1/orders/{id}/quotes
POST   /api/v1/orders/{id}/accept-quote
PATCH  /api/v1/orders/{id}/status
POST   /api/v1/orders/{id}/feedback
```

### Fabric optimization

```http
POST   /api/v1/optimizer/layouts
GET    /api/v1/optimizer/layouts/{id}
POST   /api/v1/optimizer/layouts/{id}/validate
GET    /api/v1/optimizer/layouts/{id}/export
GET    /api/v1/inventory
POST   /api/v1/inventory
POST   /api/v1/inventory/movements
```

### Business operations

```http
GET    /api/v1/dashboard
GET    /api/v1/analytics/revenue
GET    /api/v1/analytics/fabric-savings
GET    /api/v1/analytics/workload
POST   /api/v1/appointments
POST   /api/v1/payments
POST   /api/v1/payments/webhook
GET    /api/v1/ledger
POST   /api/v1/ledger
```

Long-running image generation and optimization requests return a job identifier. Provide authenticated job status polling and clear failure messages.

Generate interactive API documentation through FastAPI.

---

# 12. UI/UX Design Guidelines

## 12.1 Visual identity

SilaiAI should feel like a premium Indian fashion brand combined with a modern productivity application.

### Colour palette

| Purpose | Colour | Hex |
|---|---|---|
| Primary | Deep maroon | `#79283D` |
| Secondary | Dusty rose | `#D9A5A5` |
| Background | Warm ivory | `#FFFAF5` |
| Accent | Antique gold | `#B88A44` |
| Primary text | Charcoal | `#242020` |
| Success | Forest green | `#267052` |
| Surface | White | `#FFFFFF` |
| Border | Warm beige | `#E9DDD2` |

Use gold and dusty rose primarily for decorative elements. Maintain accessible text contrast.

### Typography

- Headings — Playfair Display
- Body — Inter
- Hindi and Marathi — Noto Sans Devanagari

### Design style

- Editorial fashion photography
- Subtle textile-inspired patterns
- Generous whitespace
- Rounded buttons
- Clear visual hierarchy
- Elegant micro-interactions
- Large garment previews
- Consistent iconography
- Optional dark mode

Avoid excessive gradients, unrelated decorative elements and overcrowded dashboards.

---

## 12.2 Mobile experience

Use a bottom navigation bar on customer mobile screens.

```text
┌──────────────────────────────────┐
│ SilaiAI                 मराठी  ☰ │
│                                  │
│ What would you like to stitch?   │
│                                  │
│ [ 🎙 Speak with SilaiAI        ] │
│                                  │
│ ┌──────────┐  ┌───────────────┐  │
│ │  Kurti   │  │    Blouse     │  │
│ └──────────┘  └───────────────┘  │
│                                  │
│      Discover Nearby Tailors     │
│                                  │
├──────────────────────────────────┤
│ Home  Explore  Design Orders Me  │
└──────────────────────────────────┘
```

### Accessibility features

- Minimum 44-pixel interactive targets
- Screen reader labels
- Keyboard navigation
- Visible focus states
- Adjustable text size
- High-contrast mode
- Reduced-motion support
- Read-aloud functionality
- Simple booking mode
- Low-bandwidth mode
- Image compression
- Recoverable form drafts

### Simple Mode

Add a simplified interface for users who prefer fewer choices.

Display four primary actions:

1. Find a tailor
2. Stitch new clothes
3. Alter existing clothes
4. Track my order

Provide voice guidance at every step.

---

# 13. Project Folder Structure

Create a separate SilaiAI repository. Keep the existing GitHub profile repository unchanged.

```text
silai-ai/
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   │   ├── marketplace/
│   │   │   ├── designer/
│   │   │   ├── voice/
│   │   │   ├── measurements/
│   │   │   ├── orders/
│   │   │   ├── optimizer/
│   │   │   └── dashboard/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── locales/
│   │   └── types/
│   ├── public/
│   └── tests/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── ai/
│   │   ├── optimizer/
│   │   └── workers/
│   ├── migrations/
│   └── tests/
│
├── ml/
│   ├── datasets/
│   ├── notebooks/
│   ├── preprocessing/
│   ├── training/
│   ├── evaluation/
│   ├── inference/
│   └── model_cards/
│
├── docs/
│   ├── architecture.md
│   ├── database.md
│   ├── api.md
│   ├── algorithms.md
│   ├── model-training.md
│   └── deployment.md
│
├── .github/
│   └── workflows/
│
├── docker-compose.yml
├── .env.example
├── .gitignore
├── plan.md
├── progress.md
└── README.md
```

Keep raw training datasets, private uploads, credentials and large model checkpoints outside Git.

---

# 14. Development Roadmap for AI Coding Agents

Development must proceed through independently testable milestones. Use completion criteria instead of fixed delivery dates.

## Phase 1 — Foundation

- [ ] Initialize frontend and backend.
- [ ] Configure TypeScript, formatting and linting.
- [ ] Configure PostgreSQL and migrations.
- [ ] Configure Docker Compose.
- [ ] Implement authentication.
- [ ] Implement role-based authorization.
- [ ] Create design tokens.
- [ ] Configure all three languages.
- [ ] Configure automated tests.
- [ ] Create development seed data.

**Completion criteria:** The application runs locally, users can authenticate and language selection persists.

## Phase 2 — Customer experience

- [ ] Homepage
- [ ] Garment catalogue
- [ ] Customer dashboard
- [ ] Tailor discovery
- [ ] Tailor profiles
- [ ] Search and filtering
- [ ] Responsive navigation
- [ ] Measurement passport
- [ ] Saved designs
- [ ] Accessibility controls

**Completion criteria:** Customers can discover tailors and manage measurement profiles on mobile and desktop.

## Phase 3 — Marketplace and business operations

- [ ] Tailor onboarding
- [ ] Digital storefront
- [ ] Service pricing
- [ ] Appointment scheduling
- [ ] Quotation management
- [ ] Order creation
- [ ] Status tracking
- [ ] Customer records
- [ ] Inventory management
- [ ] Digital ledger

**Completion criteria:** A customer and tailor can complete an entire order using separate accounts.

## Phase 4 — Fabric optimization engine

- [ ] Define pattern data structures.
- [ ] Implement baseline packing algorithm.
- [ ] Implement MaxRects.
- [ ] Add geometry validation.
- [ ] Build interactive canvas.
- [ ] Calculate utilization.
- [ ] Calculate fabric savings.
- [ ] Save layouts.
- [ ] Export layouts.
- [ ] Benchmark optimization performance.

**Completion criteria:** Valid layouts can be generated, independently checked, visualized and compared against the baseline.

## Phase 5 — Neural network

- [ ] Collect and document dataset.
- [ ] Clean and label images.
- [ ] Train baseline classifier.
- [ ] Fine-tune CNN.
- [ ] Evaluate on held-out data.
- [ ] Generate confusion matrix.
- [ ] Export model.
- [ ] Integrate inference API.
- [ ] Add manual correction.
- [ ] Record model version.

**Completion criteria:** The website performs real fabric inference using the trained model, with documented metrics and uncertainty handling.

## Phase 6 — Generative AI

- [ ] Implement AI provider interface.
- [ ] Create garment preference extraction.
- [ ] Integrate outfit image generation.
- [ ] Implement design customization.
- [ ] Build tailoring knowledge base.
- [ ] Implement RAG.
- [ ] Add upcycling recommendations.
- [ ] Implement smart budget suggestions.
- [ ] Add AI rate limits.
- [ ] Test provider failures.

**Completion criteria:** Customers can create, customize, save and attach an AI-generated design to an order.

## Phase 7 — Voice and accessibility

- [ ] English speech recognition
- [ ] Hindi speech recognition
- [ ] Marathi speech recognition
- [ ] Multilingual text-to-speech
- [ ] Voice-based navigation
- [ ] Voice-based booking
- [ ] Voice-enabled ledger
- [ ] Editable transcripts
- [ ] Confirmation screens
- [ ] Simple Mode

**Completion criteria:** A customer can request a quotation through voice in each supported language, with manual fallback available.

## Phase 8 — Advanced differentiating features

- [ ] Design Remix
- [ ] Family Wardrobe
- [ ] Fit Memory
- [ ] Design Voting Room
- [ ] Digital Clothing Passport
- [ ] Occasion Planner
- [ ] Fabric remnant detection
- [ ] Irregular polygon nesting
- [ ] Delivery prediction
- [ ] Personalized recommendations

**Completion criteria:** Each released feature has a complete user workflow, persistent data and automated tests.

## Phase 9 — Payments and deployment

- [ ] Payment sandbox integration
- [ ] Payment webhook verification
- [ ] Pay-at-shop option
- [ ] Admin dashboard
- [ ] Error monitoring
- [ ] Performance testing
- [ ] Security review
- [ ] Database backup and restore test
- [ ] CI/CD pipeline
- [ ] Public demo deployment
- [ ] Documentation
- [ ] Demo video

**Completion criteria:** A deployed demo supports the complete customer-to-tailor workflow with test payments and documented setup.

---

# 15. Feature Prioritization

Avoid attempting every feature in the first development iteration.

| Feature | MVP | Advanced |
|---|:---:|:---:|
| Customer website | ✅ | |
| Tailor dashboard | ✅ | |
| Multi-vendor marketplace | ✅ | |
| English, Hindi and Marathi | ✅ | |
| Multilingual voice assistant | ✅ | |
| Measurement passport | ✅ | |
| AI fashion designer | ✅ | |
| Fabric classification CNN | ✅ | |
| Rectangular fabric optimizer | ✅ | |
| Appointment booking | ✅ | |
| Order tracking | ✅ | |
| Basic inventory | ✅ | |
| Digital ledger | ✅ | |
| Upcycling recommendations | ✅ | |
| Payment sandbox | ✅ | |
| Family Wardrobe | | ✅ |
| Design Remix | | ✅ |
| Digital Clothing Passport | | ✅ |
| Design Voting | | ✅ |
| Fit Memory | | ✅ |
| Polygon optimization | | ✅ |
| Fabric segmentation | | ✅ |
| Delivery prediction | | ✅ |
| Virtual try-on | | ✅ |
| Multi-branch management | | ✅ |

Virtual try-on remains an optional later experiment. Generated previews must be identified as approximations and must never replace confirmed measurements.

---

# 16. Security and Privacy

- Authenticate all private API requests.
- Enforce role and shop permissions on the server.
- Keep AI and payment credentials on the backend.
- Use private storage and temporary signed URLs.
- Validate file type and upload size.
- Remove unnecessary image metadata.
- Encrypt sensitive measurements.
- Provide explicit consent controls.
- Prevent cross-shop customer data access.
- Allow customers to delete personal data.
- Keep audit records for sensitive actions.
- Verify payment signatures.
- Apply API rate limits.
- Avoid sending unnecessary personal information to AI providers.
- Obtain separate consent before using customer data for model training.
- Avoid logging raw measurements, personal photographs or voice transcripts.
- Review applicable privacy and payment obligations before commercial launch.

---

# 17. Testing and Acceptance Criteria

## Functional testing

| Scenario | Expected result |
|---|---|
| Customer switches to Marathi | Interface changes without losing form data |
| Customer books through Hindi voice | Structured quotation request is displayed for confirmation |
| Microphone permission denied | Manual booking remains available |
| Two customers select the same slot | Only one booking succeeds |
| Tailor accesses another shop's order | Access is denied |
| Customer revokes measurement sharing | Unauthorized future access is denied |
| AI service becomes unavailable | Manual workflow remains functional |
| Fabric does not fit required patterns | Optimizer reports infeasibility |
| Model confidence is insufficient | Customer is asked to confirm fabric |
| Payment webhook arrives twice | Payment is recorded once |
| Customer changes measurements | Existing orders retain their original snapshots |
| Tailor attempts invalid order transition | Backend rejects the update |

## Performance targets

| Metric | Initial target |
|---|---:|
| Mobile Lighthouse accessibility | ≥ 90 |
| Mobile Lighthouse performance | ≥ 85 |
| Standard API response time, p95 | < 500 ms |
| Fabric classifier inference on selected host | < 2 seconds |
| Rectangular optimizer for 50 pieces | < 3 seconds |
| Invalid accepted cutting layouts | 0 |
| Critical booking workflow test pass rate | 100% |

These are engineering targets. Record achieved results after testing on documented hardware and network conditions.

## AI evaluation

- Evaluate classification against a held-out dataset.
- Compare the optimizer against a baseline using at least 100 reproducible test cases.
- Evaluate multilingual voice intent recognition using at least 30 representative utterances per language.
- Check generated design specifications against user-selected constraints.
- Test incorrect, ambiguous and conflicting customer instructions.
- Record actual AI costs and inference latency.
- Publish model limitations and failure examples.

---

# 18. Business Model

Potential revenue streams to validate with real tailors and customers.

| Model | Proposed pricing |
|---|---|
| Customer account | Free |
| Basic tailor storefront | Free |
| Tailor Pro | ₹299/month |
| Boutique Pro | ₹799/month |
| Marketplace commission | 3–5% |
| Premium AI designs | Credit-based |
| Advanced analytics | Premium subscription |

Treat these as pricing experiments.

### Initial market validation

- Interview five local tailors.
- Interview ten potential customers.
- Observe an existing tailoring order workflow.
- Collect common garment terminology in Marathi and Hindi.
- Validate measurement fields and cutting constraints.
- Compare optimized layouts against tailor-created layouts.
- Pilot the application with at least one willing boutique.
- Record feedback and prioritize improvements.

---

# 19. Hackathon Demonstration

Prepare a three-minute demonstration around one complete customer journey.

### Scene 1 — Voice ordering

A customer speaks in Marathi.

> मला दिवाळीसाठी लाल रंगाची कुर्ती शिवायची आहे. माझं बजेट पंधराशे रुपये आहे.

The assistant extracts colour, garment, occasion and budget.

### Scene 2 — Neural network

The customer uploads a fabric image.

The trained CNN predicts the likely fabric type. The customer confirms it.

### Scene 3 — Generative AI

The platform generates personalized outfit concepts.

The customer selects a design and requests a quotation from a nearby tailor.

### Scene 4 — Tailor dashboard

The tailor receives the request with approved measurements and garment specifications.

### Scene 5 — Fabric optimization

The tailor opens the cutting optimizer.

Display the traditional and optimized layouts side by side, including calculated fabric utilization and estimated savings.

### Scene 6 — Sustainable fashion

SilaiAI identifies a reusable leftover region and generates matching accessory suggestions.

### Scene 7 — Order tracking

The customer accepts the quotation and tracks stitching progress in Marathi.

This single demonstration showcases the frontend, backend, DBMS, neural network, generative AI, multilingual speech and optimization algorithms.

---

# 20. Resume and GitHub Deliverables

The completed repository should include:

- Professional README
- Live application link
- Recorded demonstration
- Architecture diagram
- ER diagram
- Database schema
- API documentation
- Neural network training notebook
- Model evaluation report
- Confusion matrix
- Optimization benchmark report
- Sample cutting layouts
- Docker setup
- CI/CD configuration
- Automated test results
- Screenshots in all three languages
- Privacy and security documentation

### Sample resume entry

**SilaiAI | Next.js, FastAPI, PostgreSQL, PyTorch, Generative AI**

- Developed a multilingual tailoring marketplace supporting AI-assisted garment customization, voice-based booking and digital measurement management.
- Fine-tuned a convolutional neural network for fabric classification, achieving **[measured macro F1-score]** on a held-out dataset.
- Implemented a two-dimensional fabric optimization engine using MaxRects, reducing consumed fabric length by **[measured percentage]** against a baseline.
- Designed a multi-tenant PostgreSQL database with transactional booking, geospatial search, vector retrieval and role-based authorization.
- Integrated multilingual generative AI and speech interfaces supporting English, Hindi and Marathi.

Replace placeholders only after evaluation.

---

# 21. Instructions for the AI Coding Agent

The following instructions should govern implementation when this document is passed to an AI development tool.

1. Read the complete `plan.md` before writing application code.
2. Create `progress.md` to track milestones, completed tasks, known issues and test results.
3. Implement the project phase by phase.
4. Complete and test the current phase before starting the next one.
5. Use real database-backed functionality.
6. Keep sample data isolated to development and demo environments.
7. Never present simulated AI output as genuine model inference.
8. Implement a modular backend with separate application, database, AI and optimization services.
9. Maintain strict TypeScript and Python type validation.
10. Build responsive components for mobile, tablet and desktop.
11. Support all three languages from the first frontend milestone.
12. Implement loading, empty, success and error states.
13. Maintain database migrations for every schema change.
14. Generate automated tests alongside functionality.
15. Keep secrets in environment variables.
16. Document external services requiring API keys.
17. Provide functional manual alternatives when external APIs are unavailable.
18. Avoid introducing paid dependencies without documenting costs.
19. Preserve existing working functionality during subsequent phases.
20. Update the README, architecture documentation and progress tracker after each milestone.
21. Record implementation decisions and unresolved limitations.
22. Run linting, type checking, tests and production builds before declaring a milestone complete.
23. Prioritize the MVP before implementing advanced features.
24. Do not fabricate model accuracy, customer reviews, business revenue or fabric savings.
25. Keep the application runnable locally through documented setup commands.

---

# 22. Definition of Done

SilaiAI reaches its first complete release when:

- [ ] Customers and tailors can register independently.
- [ ] Tailors can create their own digital storefronts.
- [ ] Customers can discover and compare tailors.
- [ ] English, Hindi and Marathi work throughout core workflows.
- [ ] Customers can request bookings using voice.
- [ ] Customers can generate and customize outfit designs.
- [ ] A genuinely trained CNN performs fabric classification.
- [ ] Tailors can generate validated fabric cutting layouts.
- [ ] Customers can manage private measurement profiles.
- [ ] Quotations and orders work end to end.
- [ ] Customers can track their orders.
- [ ] Tailors can manage inventory and business transactions.
- [ ] Role-based authorization is tested.
- [ ] Database migrations work from an empty database.
- [ ] The application is deployed successfully.
- [ ] Model and optimization benchmarks are documented.
- [ ] The GitHub repository contains complete technical documentation.

---

**Final product positioning**

> SilaiAI is a multilingual, AI-powered tailoring ecosystem that brings personalized fashion, intelligent fabric optimization and digital business management to India's local tailoring industry.

**Recommended development priority:** Build the marketplace, multilingual voice experience, trained fabric classifier and cutting optimization engine first. These four capabilities form the strongest technical demonstration and provide the foundation for the remaining features.

**Planning assumptions:** Development will use AI coding tools, so milestones are based on verified functionality instead of a fixed weekly schedule. The project supports both independent boutique websites and a shared marketplace. This document is the proposed content for `plan.md`. The file has not been written because the current session is in Plan Mode.
