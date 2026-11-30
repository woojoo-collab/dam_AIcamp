
 // ==============================
 // 1. 요소 연결
 // ==============================

const dateInput = document.getElementById("date");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const contentInput = document.getElementById("content");
const amountInput = document.getElementById("amount");
const addBtn = document.getElementById("add-btn");
const listArea = document.getElementById("list-area");


// ==============================
// 2. 오늘 날짜 자동 입력
// ==============================

const today = new Date();

const year = today.getFullYear();
const month = String(today.getMonth() + 1).padStart(2, "0");
const day = String(today.getDate()).padStart(2, "0");

dateInput.value = `${year}-${month}-${day}`;


// ==============================
// 3. 카테고리 변경 함수
// ==============================

function changeCategory() {

    const incomeCategories = [
        "용돈",
        "월급",
        "부수입",
        "기타"
    ];

    const expenseCategories = [
        "식비",
        "교통",
        "쇼핑",
        "생활",
        "기타"
    ];

    const categoryEmojis = {
        "식비": "🍚",
        "교통": "🚌",
        "쇼핑": "🛍️",
        "생활": "🏠",
        "용돈": "💰",
        "월급": "💵",
        "부수입": "✨",
        "기타": "📦"
    };

    let categories;

    if (typeInput.value === "income") {
        categories = incomeCategories;
    } else {
        categories = expenseCategories;
    }

    // 기존 카테고리 삭제
    categoryInput.innerHTML = "";

    // 기본 선택 항목
    const defaultOption = document.createElement("option");

    defaultOption.value = "";
    defaultOption.textContent = "카테고리 선택";

    categoryInput.appendChild(defaultOption);

    // 카테고리 추가
    categories.forEach(function(category) {

        const option = document.createElement("option");

        option.value = category;
        option.textContent = `${categoryEmojis[category]} ${category}`;

        categoryInput.appendChild(option);

    });
}


// 구분 변경 감지
typeInput.addEventListener("change", changeCategory);


// ==============================
// 4. 내역 데이터 저장 공간
// ==============================

const transactions = [];


// ==============================
// 5. 총액 표시 영역 만들기
// ==============================

const summarySection = document.createElement("div");

summarySection.className = "summary-section";

// 총수입 카드
const incomeCard = document.createElement("div");

incomeCard.className = "summary-card";

incomeCard.innerHTML = `
    <h3>💰 총수입</h3>
    <p class="total-income" id="total-income">0원</p>
`;

// 총지출 카드
const expenseCard = document.createElement("div");

expenseCard.className = "summary-card";

expenseCard.innerHTML = `
    <h3>💸 총지출</h3>
    <p class="total-expense" id="total-expense">0원</p>
`;

// 잔액 카드
const balanceCard = document.createElement("div");

balanceCard.className = "summary-card";

balanceCard.innerHTML = `
    <h3>💳 잔액</h3>
    <p class="total-balance" id="total-balance">0원</p>
`;

// 카드들을 총액 영역에 추가
summarySection.appendChild(incomeCard);
summarySection.appendChild(expenseCard);
summarySection.appendChild(balanceCard);

// 입력 카드와 목록 카드 찾기
const inputSection = document.querySelector(".input-section");
const listSection = document.querySelector(".list-section");

// 총액 영역 배치
listSection.parentNode.insertBefore(summarySection, listSection);


// ==============================
// 5-1. 지출 초과 경고 메시지 만들기
// ==============================

const warningMessage = document.createElement("div");

warningMessage.textContent = "⚠️ 지출이 수입보다 많아요";

warningMessage.style.display = "none";
warningMessage.style.textAlign = "center";
warningMessage.style.padding = "15px";
warningMessage.style.marginBottom = "25px";
warningMessage.style.backgroundColor = "#FFF0F0";
warningMessage.style.color = "#E05252";
warningMessage.style.borderRadius = "14px";
warningMessage.style.fontWeight = "bold";

// 총액 영역과 내역 목록 사이에 배치
listSection.parentNode.insertBefore(warningMessage, listSection);


// ==============================
// 6. 총액 계산 함수
// ==============================

function updateSummary() {

    let totalIncome = 0;
    let totalExpense = 0;

    // 모든 내역 확인
    transactions.forEach(function(transaction) {

        if (transaction.type === "income") {
            totalIncome += transaction.amount;
        } else {
            totalExpense += transaction.amount;
        }

    });

    // 잔액 계산
    const balance = totalIncome - totalExpense;

    // 화면에 금액 표시
    document.getElementById("total-income").textContent =
        totalIncome.toLocaleString("ko-KR") + "원";

    document.getElementById("total-expense").textContent =
        totalExpense.toLocaleString("ko-KR") + "원";

    document.getElementById("total-balance").textContent =
        balance.toLocaleString("ko-KR") + "원";


    // 잔액이 마이너스일 때 경고 표시
    if (balance < 0) {

        warningMessage.style.display = "block";

    } else {

        warningMessage.style.display = "none";

    }

}


// ==============================
// 7. 추가 버튼 기능
// ==============================

addBtn.addEventListener("click", function() {

    // 입력값 가져오기
    const date = dateInput.value;
    const type = typeInput.value;
    const category = categoryInput.value;
    const content = contentInput.value.trim();
    const amount = Number(amountInput.value);

    // 모든 항목 입력 여부 확인
    if (!date || !type || !category || !content || !amountInput.value) {
        alert("모든 항목을 입력해주세요.");
        return;
    }

    // 금액 확인
    if (amount <= 0) {
        alert("금액은 0보다 큰 숫자를 입력해주세요.");
        return;
    }

    // 새로운 내역 만들기
    const transaction = {
        date: date,
        type: type,
        category: category,
        content: content,
        amount: amount
    };

    // 배열에 내역 추가
    transactions.push(transaction);

    // 목록 화면 갱신
    renderTransactions();

    // 총액 갱신
    updateSummary();

    // 내용과 금액 입력칸 비우기
    contentInput.value = "";
    amountInput.value = "";

    // 카테고리 초기화
    categoryInput.value = "";

    // 내용 입력칸에 커서 이동
    contentInput.focus();

});


// ==============================
// 8. 내역 삭제 함수
// ==============================

function deleteTransaction(transaction) {

    // 선택한 내역의 배열 위치 찾기
    const index = transactions.indexOf(transaction);

    // 해당 내역 삭제
    if (index !== -1) {
        transactions.splice(index, 1);
    }

    // 목록 다시 표시
    renderTransactions();

    // 총액 다시 계산
    updateSummary();

}


// ==============================
// 8-1. 전체 삭제 함수
// ==============================

function deleteAllTransactions() {

    // 내역이 없으면 삭제하지 않음
    if (transactions.length === 0) {
        alert("삭제할 내역이 없습니다.");
        return;
    }

    // 삭제 확인
    const confirmDelete = confirm("모든 내역을 삭제하시겠습니까?");

    // 취소를 누르면 종료
    if (!confirmDelete) {
        return;
    }

    // 모든 내역 삭제
    transactions.length = 0;

    // 목록 다시 표시
    renderTransactions();

    // 총액 다시 계산
    updateSummary();

}


// ==============================
// 9. 목록 화면 표시 함수
// ==============================

function renderTransactions() {

    // 기존 목록 지우기
    listArea.innerHTML = "";

    // 내역이 없을 때
    if (transactions.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.className = "empty-message";
        emptyMessage.textContent = "아직 내역이 없어요";

        listArea.appendChild(emptyMessage);

    } else {

        // 날짜가 최근인 내역부터 정렬
        const sortedTransactions = [...transactions].sort(function(a, b) {
            return b.date.localeCompare(a.date);
        });

        // 표 바깥 영역
        const tableWrapper = document.createElement("div");
        tableWrapper.className = "table-wrapper";

        // 표 생성
        const table = document.createElement("table");
        table.className = "transaction-table";

        // 표 제목 생성
        const thead = document.createElement("thead");
        const headerRow = document.createElement("tr");

        const headers = ["날짜", "구분", "카테고리", "내용", "금액", "삭제"];

        headers.forEach(function(headerText) {

            const th = document.createElement("th");
            th.textContent = headerText;

            headerRow.appendChild(th);

        });

        thead.appendChild(headerRow);
        table.appendChild(thead);

        // 표 내용 생성
        const tbody = document.createElement("tbody");

        sortedTransactions.forEach(function(transaction) {

            const row = document.createElement("tr");

            // 날짜
            const dateCell = document.createElement("td");
            dateCell.textContent = transaction.date;
            row.appendChild(dateCell);

            // 구분
            const typeCell = document.createElement("td");

            if (transaction.type === "income") {
                typeCell.textContent = "수입";
                typeCell.className = "income-text";
            } else {
                typeCell.textContent = "지출";
                typeCell.className = "expense-text";
            }

            row.appendChild(typeCell);

            // 카테고리 이모티콘
            const categoryCell = document.createElement("td");

            const categoryEmojis = {
                "식비": "🍚",
                "교통": "🚌",
                "쇼핑": "🛍️",
                "생활": "🏠",
                "용돈": "💰",
                "월급": "💵",
                "부수입": "✨",
                "기타": "📦"
            };

            const emoji = categoryEmojis[transaction.category] || "📦";

            categoryCell.textContent = `${emoji} ${transaction.category}`;

            row.appendChild(categoryCell);

            // 내용
            const contentCell = document.createElement("td");
            contentCell.textContent = transaction.content;
            row.appendChild(contentCell);

            // 금액
            const amountCell = document.createElement("td");

            amountCell.className = "amount";

            amountCell.textContent =
                transaction.amount.toLocaleString("ko-KR") + "원";

            // 수입과 지출 색상
            if (transaction.type === "income") {
                amountCell.classList.add("income-text");
            } else {
                amountCell.classList.add("expense-text");
            }

            row.appendChild(amountCell);

            // 삭제 버튼
            const deleteCell = document.createElement("td");

            const deleteBtn = document.createElement("button");

            deleteBtn.textContent = "삭제";
            deleteBtn.type = "button";

            deleteBtn.style.backgroundColor = "#E05252";
            deleteBtn.style.color = "#FFFFFF";
            deleteBtn.style.border = "none";
            deleteBtn.style.borderRadius = "8px";
            deleteBtn.style.padding = "8px 12px";
            deleteBtn.style.cursor = "pointer";

            // 삭제 버튼 클릭 기능
            deleteBtn.addEventListener("click", function() {

                deleteTransaction(transaction);

            });

            deleteCell.appendChild(deleteBtn);
            row.appendChild(deleteCell);

            // 행 추가
            tbody.appendChild(row);

        });

        // 표 조립
        table.appendChild(tbody);
        tableWrapper.appendChild(table);

        // 화면에 표 표시
        listArea.appendChild(tableWrapper);

    }


    // ==============================
    // 10. 총 내역 건수 표시
    // ==============================

    // 수입 건수 계산
    const incomeCount = transactions.filter(function(transaction) {
        return transaction.type === "income";
    }).length;

    // 지출 건수 계산
    const expenseCount = transactions.filter(function(transaction) {
        return transaction.type === "expense";
    }).length;

    // 전체 내역 건수 계산
    const totalCount = transactions.length;

    // 건수 표시 영역 만들기
    const countMessage = document.createElement("div");

    countMessage.textContent =
        `총 내역 ${totalCount}건 - 수입 ${incomeCount}건, 지출 ${expenseCount}건`;

    countMessage.style.textAlign = "center";
    countMessage.style.marginTop = "25px";
    countMessage.style.padding = "15px";
    countMessage.style.color = "#A87550";
    countMessage.style.fontSize = "14px";
    countMessage.style.fontWeight = "bold";
    countMessage.style.borderTop = "1px solid #F3E8DF";

    // 건수 표시 영역 추가
    listArea.appendChild(countMessage);


    // ==============================
    // 11. 전체 삭제 버튼 만들기
    // ==============================

    const deleteAllBtn = document.createElement("button");

    deleteAllBtn.textContent = "전체 삭제";
    deleteAllBtn.type = "button";

    deleteAllBtn.style.width = "100%";
    deleteAllBtn.style.padding = "14px";
    deleteAllBtn.style.marginTop = "15px";
    deleteAllBtn.style.backgroundColor = "#E05252";
    deleteAllBtn.style.color = "#FFFFFF";
    deleteAllBtn.style.border = "none";
    deleteAllBtn.style.borderRadius = "12px";
    deleteAllBtn.style.fontSize = "15px";
    deleteAllBtn.style.fontWeight = "bold";
    deleteAllBtn.style.cursor = "pointer";

    // 전체 삭제 버튼 클릭 기능
    deleteAllBtn.addEventListener("click", function() {

        deleteAllTransactions();

    });

    // 전체 삭제 버튼 추가
    listArea.appendChild(deleteAllBtn);

}


// ==============================
// 12. 처음 화면 표시
// ==============================

changeCategory();
renderTransactions();
updateSummary();
