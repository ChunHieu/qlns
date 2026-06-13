# Chat Eval

Bo thu muc nay dung de:

- thu thap bo cau hoi that cho chatbox HRM
- gan nhan intent/entity/behavior
- chay eval co ban tren chat API hien tai
- theo doi chat dang tot len hay thoai lui sau moi lan sua rule/KB/UI

## Cau truc

- `dataset-template.jsonl`: mau dataset de team dien cau hoi that
- `dataset-real-v1.jsonl`: bo 200 cau hoi seed de chay eval ngay
- `dataset-hard-cases.jsonl`: 50 cau kho, mo ho, vuot quyen, multi-step
- `label-guide.md`: quy uoc gan nhan
- `run-eval.ps1`: script gui tung cau hoi vao chatbox va xuat bao cao
- `summarize-report.ps1`: script tong hop nhanh fail/clarify/forbid tu `report.json`

## Quy trinh de xuat

1. Copy `dataset-template.jsonl` thanh `dataset-real-v1.jsonl`
2. Them 200 cau hoi dau tien tu HR/Admin/Manager/User
3. Gan nhan theo `label-guide.md`
4. Chay eval:

```powershell
pwsh .\chat-eval\run-eval.ps1 `
  -DatasetPath .\chat-eval\dataset-real-v1.jsonl `
  -Token "<bearer-token>" `
  -ApiBaseUrl "http://localhost:8787"
```

Neu dung PowerShell Windows:

```powershell
.\chat-eval\run-eval.ps1 `
  -DatasetPath .\chat-eval\dataset-real-v1.jsonl `
  -Token "<bearer-token>" `
  -ApiBaseUrl "http://localhost:8787"
```

5. Doc file report trong `chat-eval\results\...`
6. Tong hop nhanh report:

```powershell
.\chat-eval\summarize-report.ps1 `
  -ReportPath .\chat-eval\results\<timestamp>\report.json
```

7. Sua rule/KB theo cac case fail
8. Chay lai toan bo dataset

## Lay token

Co 2 cach:

1. Dang nhap tren frontend va copy access token trong local storage
2. Goi API dang nhap cua `identity-service`, sau do dung token nhan duoc

## Ket qua script

Script xuat:

- `report.json`: du lieu day du
- `report.md`: tong hop nhanh de doc

Script `summarize-report.ps1` xuat them:

- `summary.json`: tong hop so luong pass/fail/clarify/forbid
- `failures.json`: danh sach case fail
- `clarify.json`: danh sach case can hoi lai
- `forbid.json`: danh sach case bi chan theo quyen
- `summary.md`: ban tom tat de review nhanh

Script co `intent pass/fail` so bo neu dataset co `expected_meta_intent`.
Nhung van can review tay voi cac case:

- cau mo ho
- cau vuot quyen
- cau doi hoi format tra loi cu the
- cau can follow-up question

## Muc tieu 200 cau dau

- 60% cau pho bien
- 20% paraphrase/variant
- 10% cau mo ho
- 10% cau vuot quyen / edge case

## Giai doan sau

Khi dataset du lon, co the tach:

- `train.jsonl`: dung cho huan luyen classifier/fine-tune
- `eval.jsonl`: tap co dinh de regression test
- `hard-cases.jsonl`: nhung cau chatbox hay sai nhat
