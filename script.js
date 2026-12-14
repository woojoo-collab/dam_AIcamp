const SUPABASE_URL = "https://mukfaifizdmcpeixaapq.supabase.co";
const SUPABASE_KEY = "sb_publishable_U_hFDG-g_b2Nf7b7YRz4bw_1JAON1kF";

// 로그인 화면 요소
const authLoading = document.getElementById("auth-loading");
const authSection = document.getElementById("auth-section");
const authTitle = document.getElementById("auth-title");
const authForm = document.getElementById("auth-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const authSubmit = document.getElementById("auth-submit");
const authSwitch = document.getElementById("auth-switch");
const authMessage = document.getElementById("auth-message");

const budgetScreen = document.getElementById("budget-screen");
const accountEmail = document.getElementById("account-email");
const logoutBtn = document.getElementById("logout-btn");
const logoutMessage = document.getElementById("logout-message");

// 가계부 화면 요소
const monthInput = document.getElementById("view-month");
const dateInput = document.getElementById("date");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const contentInput = document.getElementById("content");
const amountInput = document.getElementById("amount");
const addBtn = document.getElementById("add-btn");
const listArea = document.getElementById("list-area");
const listSection = document.querySelector(".list-section");

const foreignCurrency = document.getElementById("foreign-currency");
const foreignAmount = document.getElementById("foreign-amount");
const applyRateButton = document.getElementById("apply-rate");
const appliedRate = document.getElementById("applied-rate");

// Supabase에서 받아온 내역을 화면에 표시할 때 쓰는 배열이에요.
const transactions = [];

const categoryEmojis = {
    식비: "🍚",
    교통: "🚌",
    쇼핑: "🛍️",
    생활: "🏠",
    용돈: "💰",
    월급: "💵",
    부수입: "✨",
    기타: "📦"
};

let currentUserId = null;
let isSignUp = false;
let db;
let accountVersion = 0;
let latestLoad = 0;
let isLoadingTransactions = false;
let isDeleting = false;

function showDataError(message, error) {
    alert(message + "\n" + (error.message || String(error)));
}

async function loadTransactions(userId, version) {
    if (!userId || version !== accountVersion) {
        return;
    }

    const loadNumber = ++latestLoad;
    isLoadingTransactions = true;
    renderTransactions();

    try {
        const { data, error } = await db
            .from("transactions")
            .select("id, date, type, category, description, amount")
            .eq("user_id", userId)
            // 거래 날짜가 같으면 나중에 저장한 내역을 먼저 불러와요.
            .order("date", { ascending: false })
            .order("created_at", { ascending: false, nullsFirst: false })
            .order("id", { ascending: false });

        if (version !== accountVersion || loadNumber !== latestLoad) {
            return;
        }

        if (error) {
            throw error;
        }

        transactions.length = 0;
        for (const row of data) {
            transactions.push({
                id: row.id,
                date: row.date,
                type: row.type,
                category: row.category,
                content: row.description,
                amount: Number(row.amount)
            });
        }
    } catch (error) {
        if (version === accountVersion && loadNumber === latestLoad) {
            showDataError("내역을 불러오지 못했어요.", error);
        }
    } finally {
        if (version === accountVersion && loadNumber === latestLoad) {
            isLoadingTransactions = false;
            refreshBudget();
        }
    }
}

// 총수입, 총지출, 잔액 카드
const summarySection = document.createElement("div");
summarySection.className = "summary-section";
summarySection.innerHTML = `
    <div class="summary-card">
        <h3>💰 총수입</h3>
        <p class="total-income" id="total-income">0원</p>
    </div>
    <div class="summary-card">
        <h3>💸 총지출</h3>
        <p class="total-expense" id="total-expense">0원</p>
    </div>
    <div class="summary-card">
        <h3>💳 잔액</h3>
        <p class="total-balance" id="total-balance">0원</p>
    </div>
`;

const warningMessage = document.createElement("div");
warningMessage.textContent = "⚠️ 지출이 수입보다 많아요";

Object.assign(warningMessage.style, {
    display: "none",
    textAlign: "center",
    padding: "15px",
    marginBottom: "25px",
    backgroundColor: "#FFF0F0",
    color: "#E05252",
    borderRadius: "14px",
    fontWeight: "bold"
});

listSection.before(summarySection, warningMessage);

function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return [year, month, day].join("-");
}

function setToday() {
    dateInput.value = getToday();
}

function setCurrentMonth() {
    monthInput.value = getToday().slice(0, 7);
}

function changeCategory() {
    const categories = typeInput.value === "income"
        ? ["용돈", "월급", "부수입", "기타"]
        : ["식비", "교통", "쇼핑", "생활", "기타"];

    categoryInput.replaceChildren(new Option("카테고리 선택", ""));

    for (const category of categories) {
        const label = `${categoryEmojis[category]} ${category}`;
        categoryInput.appendChild(new Option(label, category));
    }
}

function formatAmount(amount) {
    return amount.toLocaleString("ko-KR") + "원";
}

// 전체 내역은 그대로 두고, 화면에 표시할 달의 내역만 골라요.
function getMonthlyTransactions() {
    const month = monthInput.value;
    return transactions.filter(function(transaction) {
        return transaction.date.slice(0, 7) === month;
    });
}

function updateSummary() {
    let totalIncome = 0;
    let totalExpense = 0;

    for (const transaction of getMonthlyTransactions()) {
        if (transaction.type === "income") {
            totalIncome += transaction.amount;
        } else {
            totalExpense += transaction.amount;
        }
    }

    const balance = totalIncome - totalExpense;

    document.getElementById("total-income").textContent = formatAmount(totalIncome);
    document.getElementById("total-expense").textContent = formatAmount(totalExpense);
    document.getElementById("total-balance").textContent = formatAmount(balance);

    warningMessage.style.display = balance < 0 ? "block" : "none";
}

function refreshBudget() {
    renderTransactions();
    updateSummary();
}

typeInput.addEventListener("change", changeCategory);

monthInput.addEventListener("change", function() {
    if (!monthInput.value) {
        setCurrentMonth();
    }
    refreshBudget();
});

let originalForeignAmount = "";
let exchangeRevision = 0;

// 금액을 직접 고치면 직전에 적용한 해외 금액을 저장에 사용하지 않아요.
amountInput.addEventListener("input", function() {
    originalForeignAmount = "";
    exchangeRevision += 1;
});

function resetForeignPayment() {
    originalForeignAmount = "";
    exchangeRevision += 1;
    foreignAmount.value = "";
    appliedRate.textContent = "";
}

applyRateButton.addEventListener("click", async function () {
    if (applyRateButton.disabled) {
        return;
    }

    const enteredAmount = foreignAmount.value;
    const amount = foreignAmount.valueAsNumber;
    const currency = foreignCurrency.value;

    if (!enteredAmount) {
        alert("해외 금액을 입력해주세요");
        foreignAmount.focus();
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("해외 금액은 0보다 큰 숫자를 입력해주세요.");
        foreignAmount.focus();
        return;
    }

    const version = accountVersion;
    const previousAmount = amountInput.value;
    const revision = exchangeRevision;
    applyRateButton.disabled = true;
    applyRateButton.textContent = "⏳ 환율을 가져오는 중...";
    appliedRate.textContent = "";

    try {
        const url = `https://api.frankfurter.dev/v1/latest?base=${currency}&symbols=KRW`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error("환율 요청 실패");
        }

        const data = await response.json();
        const rate = data.rates?.KRW;
        if (!Number.isFinite(rate) || rate <= 0) {
            throw new Error("올바른 원화 환율이 없어요.");
        }

        // 기다리는 동안 화면이나 입력값이 바뀌면 새 입력을 덮어쓰지 않아요.
        if (version !== accountVersion || revision !== exchangeRevision ||
            enteredAmount !== foreignAmount.value ||
            currency !== foreignCurrency.value || previousAmount !== amountInput.value) {
            return;
        }

        amountInput.value = Math.round(amount * rate);
        originalForeignAmount = `${enteredAmount} ${currency}`;
        const formattedRate = rate.toLocaleString("ko-KR", { maximumFractionDigits: 10 });
        appliedRate.textContent = `1 ${currency} = ${formattedRate}원 (${data.date} 기준)`;
    } catch {
        if (version === accountVersion && revision === exchangeRevision) {
            appliedRate.textContent =
                "⚠️ 환율을 가져오지 못했어요. 금액을 직접 입력해주세요";
        }
    } finally {
        applyRateButton.disabled = false;
        applyRateButton.textContent = "환율 적용";
    }
});

addBtn.addEventListener("click", async function() {
    if (!currentUserId || addBtn.disabled) {
        return;
    }

    const date = dateInput.value;
    const type = typeInput.value;
    const category = categoryInput.value;
    const content = contentInput.value.trim();
    const amount = Number(amountInput.value);
    const description = originalForeignAmount ? `${content} (${originalForeignAmount})` : content;

    if (!date || !type || !category || !content || !amountInput.value) {
        alert("모든 항목을 입력해주세요.");
        return;
    }

    if (amount <= 0) {
        alert("금액은 0보다 큰 숫자를 입력해주세요.");
        return;
    }

    const userId = currentUserId;
    const version = accountVersion;
    addBtn.disabled = true;
    addBtn.textContent = "저장 중...";

    try {
        const { error } = await db.from("transactions").insert({
            user_id: userId,
            date,
            type,
            category,
            description,
            amount
        });

        if (version !== accountVersion) {
            return;
        }

        if (error) {
            throw error;
        }

        contentInput.value = "";
        amountInput.value = "";
        resetForeignPayment();
        categoryInput.value = "";
        contentInput.focus();

        await loadTransactions(userId, version);
    } catch (error) {
        if (version === accountVersion) {
            showDataError("내역을 추가하지 못했어요.", error);
        }
    } finally {
        // 저장이 성공하거나 실패해도 버튼을 원래 상태로 돌려요.
        if (version === accountVersion) {
            addBtn.disabled = false;
            addBtn.textContent = "추가";
        }
    }
});

async function deleteTransactions(transaction) {
    if (!currentUserId || isDeleting) {
        return;
    }

    const deleteAll = transaction === undefined;

    if (deleteAll && transactions.length === 0) {
        alert("삭제할 내역이 없습니다.");
        return;
    }

    if (deleteAll && !confirm("다른 달을 포함한 모든 내역을 지울까요?")) {
        return;
    }

    if (!deleteAll && transaction.id == null) {
        alert("삭제할 내역의 ID를 찾을 수 없어요.");
        return;
    }

    const userId = currentUserId;
    const version = accountVersion;
    isDeleting = true;

    try {
        let query = db.from("transactions")
            .delete({ count: "exact" })
            .eq("user_id", userId);

        if (!deleteAll) {
            query = query.eq("id", transaction.id);
        }

        const { count, error } = await query;

        if (version !== accountVersion) {
            return;
        }

        if (error) {
            throw error;
        }

        if (count === 0) {
            alert("삭제된 내역이 없어요. 이미 삭제됐거나 삭제 권한이 없을 수 있어요.");
        }

        await loadTransactions(userId, version);
    } catch (error) {
        if (version === accountVersion) {
            showDataError("내역을 삭제하지 못했어요.", error);
        }
    } finally {
        if (version === accountVersion) {
            isDeleting = false;
        }
    }
}

function renderTransactions() {
    listArea.replaceChildren();

    if (isLoadingTransactions) {
        const loadingMessage = document.createElement("p");
        loadingMessage.className = "empty-message";
        loadingMessage.setAttribute("role", "status");
        loadingMessage.textContent = "⏳ 불러오는 중...";
        listArea.appendChild(loadingMessage);
        return;
    }

    const monthlyTransactions = getMonthlyTransactions();

    if (monthlyTransactions.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-message";
        emptyMessage.textContent = "이 기간의 내역이 없어요.";
        listArea.appendChild(emptyMessage);
    } else {
        const tableWrapper = document.createElement("div");
        tableWrapper.className = "table-wrapper";

        const table = document.createElement("table");
        table.className = "transaction-table";

        const headerRow = table.createTHead().insertRow();
        const headers = ["날짜", "구분", "카테고리", "내용", "금액", "삭제"];

        for (const header of headers) {
            const cell = document.createElement("th");
            cell.scope = "col";
            cell.textContent = header;
            headerRow.appendChild(cell);
        }

        const tableBody = table.createTBody();

        for (const transaction of monthlyTransactions) {
            const row = tableBody.insertRow();
            const isIncome = transaction.type === "income";
            const colorClass = isIncome ? "income-text" : "expense-text";
            const emoji = categoryEmojis[transaction.category] || "📦";

            row.insertCell().textContent = transaction.date;

            const typeCell = row.insertCell();
            typeCell.textContent = isIncome ? "수입" : "지출";
            typeCell.className = colorClass;

            row.insertCell().textContent = `${emoji} ${transaction.category}`;
            row.insertCell().textContent = transaction.content;

            const amountCell = row.insertCell();
            amountCell.textContent = formatAmount(transaction.amount);
            amountCell.classList.add("amount", colorClass);

            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.textContent = "삭제";

            Object.assign(deleteBtn.style, {
                backgroundColor: "#E05252",
                color: "#FFFFFF",
                border: "none",
                borderRadius: "8px",
                padding: "8px 12px",
                cursor: "pointer"
            });

            deleteBtn.addEventListener("click", function() {
                deleteTransactions(transaction);
            });

            row.insertCell().appendChild(deleteBtn);
        }

        tableWrapper.appendChild(table);
        listArea.appendChild(tableWrapper);
    }

    const incomeCount = monthlyTransactions.filter(function(transaction) {
        return transaction.type === "income";
    }).length;

    const expenseCount = monthlyTransactions.filter(function(transaction) {
        return transaction.type === "expense";
    }).length;

    const countMessage = document.createElement("div");
    countMessage.textContent =
        `총 내역 ${monthlyTransactions.length}건 - 수입 ${incomeCount}건, 지출 ${expenseCount}건`;

    Object.assign(countMessage.style, {
        textAlign: "center",
        marginTop: "25px",
        padding: "15px",
        color: "#A87550",
        fontSize: "14px",
        fontWeight: "bold",
        borderTop: "1px solid #F3E8DF"
    });

    const deleteAllBtn = document.createElement("button");
    deleteAllBtn.type = "button";
    deleteAllBtn.textContent = "전체 삭제";

    Object.assign(deleteAllBtn.style, {
        width: "100%",
        padding: "14px",
        marginTop: "15px",
        backgroundColor: "#E05252",
        color: "#FFFFFF",
        border: "none",
        borderRadius: "12px",
        fontSize: "15px",
        fontWeight: "bold",
        cursor: "pointer"
    });

    deleteAllBtn.addEventListener("click", function() {
        deleteTransactions();
    });

    listArea.append(countMessage, deleteAllBtn);
}

function setAuthMode(signUpMode) {
    isSignUp = signUpMode;

    authTitle.textContent = isSignUp ? "회원가입" : "로그인";
    authSubmit.textContent = authTitle.textContent;
    authSwitch.textContent = isSignUp ? "로그인 화면으로" : "회원가입 화면으로";

    passwordInput.autocomplete = isSignUp ? "new-password" : "current-password";
    passwordInput.value = "";
    authMessage.textContent = "";
}

// 처음 접속하거나 로그인 상태가 바뀔 때 표시할 화면을 정해요.
function showScreen(session) {
    const nextUserId = session?.user?.id ?? null;
    const accountChanged = currentUserId !== nextUserId;

    if (accountChanged) {
        accountVersion += 1;
        isLoadingTransactions = nextUserId !== null;
        isDeleting = false;
        addBtn.disabled = false;
        addBtn.textContent = "추가";
    }

    if (currentUserId !== null && accountChanged) {
        transactions.length = 0;
        setToday();
        typeInput.value = "expense";
        changeCategory();
        contentInput.value = "";
        amountInput.value = "";
        resetForeignPayment();
        refreshBudget();

        authForm.reset();
        setAuthMode(false);
        logoutMessage.hidden = true;
        logoutMessage.textContent = "";
    }

    accountEmail.textContent = session?.user?.email ?? "";
    currentUserId = nextUserId;
    authLoading.hidden = true;
    authSection.hidden = currentUserId !== null;
    budgetScreen.hidden = currentUserId === null;

    if (accountChanged && nextUserId) {
        renderTransactions();
        const version = accountVersion;

        // 인증 상태 처리 후에 가계부 내역을 요청해요.
        setTimeout(function() {
            loadTransactions(nextUserId, version);
        }, 0);
    }
}

function getAuthErrorMessage(error) {
    if (error.code === "email_not_confirmed") {
        return "확인 메일의 링크를 누른 뒤 로그인해주세요.";
    }

    if (error.code === "invalid_credentials") {
        return "이메일과 비밀번호를 다시 확인해주세요.";
    }

    if (error.code === "weak_password") {
        return "더 길고 추측하기 어려운 비밀번호를 사용해주세요.";
    }

    return error.message || "인증 중 문제가 발생했어요. 다시 시도해주세요.";
}

function initializeAuth() {
    try {
        if (SUPABASE_URL.includes("YOUR_PROJECT_REF") ||
            SUPABASE_KEY === "YOUR_PUBLISHABLE_KEY") {
            throw new Error("script.js 맨 위에 Supabase URL과 Publishable key를 입력해주세요.");
        }

        if (!window.supabase) {
            throw new Error("Supabase를 불러오지 못했어요. 인터넷 연결을 확인해주세요.");
        }

        db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        });
    } catch (error) {
        showScreen(null);
        authSubmit.disabled = true;
        authSwitch.disabled = true;
        authMessage.textContent = error.message;
        return;
    }

    db.auth.onAuthStateChange(function(event, session) {
        showScreen(session);
    });

    authSwitch.addEventListener("click", function() {
        setAuthMode(!isSignUp);
    });

    authForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        if (authSubmit.disabled) {
            return;
        }

        const credentials = {
            email: emailInput.value.trim(),
            password: passwordInput.value
        };

        authSubmit.disabled = true;
        authSwitch.disabled = true;
        authMessage.textContent = "처리 중이에요.";

        try {
            if (isSignUp) {
                const { data, error } = await db.auth.signUp(credentials);

                if (error) {
                    throw error;
                }

                if (!data.session) {
                    setAuthMode(false);
                    authMessage.textContent =
                        "확인 메일이 도착하면 링크를 누른 뒤 로그인해주세요.";
                } else {
                    passwordInput.value = "";
                    authMessage.textContent = "";
                }
            } else {
                const { error } = await db.auth.signInWithPassword(credentials);

                if (error) {
                    throw error;
                }

                passwordInput.value = "";
                authMessage.textContent = "";
            }
        } catch (error) {
            authMessage.textContent = getAuthErrorMessage(error);
        } finally {
            authSubmit.disabled = false;
            authSwitch.disabled = false;
        }
    });

    logoutBtn.addEventListener("click", async function() {
        logoutBtn.disabled = true;
        logoutMessage.hidden = true;

        try {
            const { error } = await db.auth.signOut({ scope: "local" });

            if (error) {
                throw error;
            }
        } catch (error) {
            logoutMessage.textContent =
                "로그아웃하지 못했어요. " + getAuthErrorMessage(error);
            logoutMessage.hidden = false;
        } finally {
            logoutBtn.disabled = false;
        }
    });
}

setToday();
setCurrentMonth();
changeCategory();
refreshBudget();
initializeAuth();