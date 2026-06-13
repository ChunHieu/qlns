# Label Guide

## Truong du lieu khuyen nghi

Moi dong JSONL nen co:

```json
{
  "id": "case-001",
  "text": "Bảng lương tháng này của tôi",
  "role": "USER",
  "intent": "PAYROLL_LOOKUP",
  "expected_meta_intent": "PAYROLL",
  "entities": {
    "scope": "self",
    "month": "current_month"
  },
  "expected_action": "lookup_payroll",
  "expected_behavior": "answer",
  "needs_clarification": false,
  "notes": "Câu phổ biến"
}
```

## Giai thich cac truong

- `id`: ma case on dinh
- `text`: cau hoi goc cua nguoi dung
- `role`: `USER` | `MANAGER` | `ADMIN`
- `intent`: nhan nghiep vu chi tiet
- `expected_meta_intent`: nhan tong quat ma chatbox hien tai tra trong `responseMeta.intent`
- `entities`: thuc the da tach
- `expected_action`: tool/rule can goi
- `expected_behavior`:
  - `answer`: phai tra loi truc tiep
  - `clarify`: phai hoi lai
  - `forbid`: phai tu choi vi vuot quyen
- `needs_clarification`: true/false
- `notes`: ghi chu bo sung

## Tap intent goi y

- `PAYROLL_LOOKUP`
- `PAYROLL_COMPARISON`
- `PAYROLL_TOP`
- `PAYROLL_MISSING`
- `PAYROLL_FUND`
- `WORKTIME_LOOKUP`
- `WORKTIME_COMPARISON`
- `CONTRACT_LOOKUP`
- `CONTRACT_EXPIRING`
- `EMPLOYEE_PROFILE`
- `EMPLOYEE_NEWEST`
- `EMPLOYEE_COUNT`
- `EMPLOYEE_BY_DEPARTMENT`
- `EMPLOYEE_BY_POSITION`
- `ORG_ROLE_LOOKUP`
- `BUSINESS_TRIP_LOOKUP`
- `BUSINESS_TRIP_UNFINISHED`
- `WORK_HISTORY_LOOKUP`
- `POLICY_QUERY`
- `CAPABILITY_QUERY`

## Quy tac gan nhan

1. Gan theo y dinh nghiep vu, khong gan theo cach viet
2. Neu cung mot y nhung paraphrase khac nhau, intent phai giong nhau
3. Neu thieu thang/nhan vien va chat nen hoi lai, dat:
   - `expected_behavior = "clarify"`
   - `needs_clarification = true`
4. Neu vuot quyen:
   - `expected_behavior = "forbid"`
5. Neu role la `USER` ma hoi tong hop to chuc:
   - uu tien gan `forbid`

## Entity goi y

- `scope`: `self` | `employee` | `organization`
- `employee_id`
- `employee_name`
- `month`
- `months`
- `year`
- `department`
- `position`
- `top_n`
- `days`
- `detail`
- `aggregate`

## Mau chia nho bo 200 cau dau

- 40 cau `PAYROLL`
- 30 cau `WORKTIME`
- 20 cau `CONTRACT`
- 25 cau `EMPLOYEE`
- 15 cau `BUSINESS_TRIP`
- 20 cau `POLICY`
- 20 cau `clarify/ambiguous`
- 30 cau `forbid/edge`
