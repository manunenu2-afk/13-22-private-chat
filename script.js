
// =================================
// 13 22 - PRIVATE CHAT APP
// =================================

// SUPABASE SETTINGS
const SUPABASE_URL = "https://quhmciotbqbabcmuqvrs.supabase.co";

// Paste your exact Supabase Publishable Key here
const SUPABASE_KEY = "sb_publishable_Bl05Ay-_DaoXfWN4wF5O-Q_pqCh-JAb";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// =================================
// LOGIN + SIGNUP
// =================================

const loginForm = document.getElementById("loginForm");

const signupButton = document.createElement("button");
signupButton.type = "button";
signupButton.textContent = "CREATE ACCOUNT";
signupButton.style.marginTop = "12px";
loginForm.appendChild(signupButton);

// SIGNUP
async function signup(email, password) {
  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password
  });

  if (error) {
    alert(error.message);
    return;
  }

  alert("13 22 Account Created!");

  if (!data.session) {
    alert("Please verify your email before login.");
  }
}

signupButton.addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!email || !password) {
    alert("Enter email and password first!");
    return;
  }

  await signup(email, password);
});

// LOGIN
async function login(email, password) {
  const { data, error } = await supabaseClient.auth
    .signInWithPassword({
      email,
      password
    });

  if (error) {
    alert(error.message);
    return;
  }

  openChat(data.user);
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  await login(email, password);
});

// =================================
// CHAT SCREEN
// =================================

let currentUser = null;
let chatChannel = null;

function openChat(user) {
  currentUser = user;

  document.body.innerHTML = `
    <div style="
      background:#09070f;
      color:white;
      min-height:100vh;
      padding:20px;
      font-family:Arial;
    ">

      <h2 style="color:#a855f7;text-align:center">
        13 22 PRIVATE CHAT
      </h2>

      <p style="text-align:center;margin:15px">
        Welcome to your private world!
      </p>

      <input
        id="receiverId"
        placeholder="Enter friend's User ID"
        style="width:100%;padding:14px;margin:10px 0"
      >

      <button id="connectButton"
        style="width:100%;padding:14px;background:#9333ea;color:white;border:0;border-radius:10px">
        OPEN CHAT
      </button>

      <div id="messages"
        style="margin-top:20px;padding:12px;min-height:250px">
        Select a friend to start chatting.
      </div>

      <input
        id="messageInput"
        placeholder="Type your message..."
        style="width:100%;padding:14px;margin-top:15px"
      >

      <button id="sendButton"
        style="width:100%;padding:14px;background:#9333ea;color:white;border:0;border-radius:10px">
        SEND MESSAGE
      </button>

      <button id="logoutButton"
        style="width:100%;padding:12px;margin-top:20px;background:#333;color:white;border:0;border-radius:10px">
        LOGOUT
      </button>

    </div>
  `;

  document.getElementById("connectButton")
    .addEventListener("click", connectChat);

  document.getElementById("sendButton")
    .addEventListener("click", sendMessage);

  document.getElementById("logoutButton")
    .addEventListener("click", logout);
}

// =================================
// LOAD MESSAGES
// =================================

let receiverId = null;

async function loadMessages() {
  if (!receiverId || !currentUser) return;

  const { data, error } = await supabaseClient
    .from("messages")
    .select("*")
    .or(
      `and(sender_id.eq.${currentUser.id},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${currentUser.id})`
    )
    .order("created_at", { ascending: true });

  if (error) {
    alert(error.message);
    return;
  }

  const box = document.getElementById("messages");
  box.innerHTML = "";

  data.forEach((msg) => {
    const item = document.createElement("p");

    item.textContent =
      (msg.sender_id === currentUser.id ? "You: " : "Friend: ") +
      msg.message;

    item.style.padding = "12px";
    item.style.margin = "8px 0";
    item.style.background = "#211a2c";
    item.style.borderRadius = "10px";

    box.appendChild(item);
  });
}

// =================================
// CONNECT CHAT
// =================================

async function connectChat() {
  receiverId = document.getElementById("receiverId")
    .value.trim();

  if (!receiverId) {
    alert("Enter friend's User ID!");
    return;
  }

  if (receiverId === currentUser.id) {
    alert("Enter your friend's ID, not your own!");
    return;
  }

  await loadMessages();

  if (chatChannel) {
    await supabaseClient.removeChannel(chatChannel);
  }

  chatChannel = supabaseClient
    .channel("private-chat-" + currentUser.id)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "messages"
      },
      () => {
        loadMessages();
      }
    )
    .subscribe();

  alert("Chat connected!");
}

// =================================
// SEND MESSAGE
// =================================

async function sendMessage() {
  if (!receiverId) {
    alert("Open a chat first!");
    return;
  }

  const input = document.getElementById("messageInput");
  const message = input.value.trim();

  if (!message) return;

  const { error } = await supabaseClient
    .from("messages")
    .insert({
      sender_id: currentUser.id,
      receiver_id: receiverId,
      message: message
    });

  if (error) {
    alert(error.message);
    return;
  }

  input.value = "";
  await loadMessages();
}

// =================================
// LOGOUT
// =================================

async function logout() {
  if (chatChannel) {
    await supabaseClient.removeChannel(chatChannel);
    chatChannel = null;
  }

  await supabaseClient.auth.signOut();
  location.reload();
}

// =================================
// CHECK EXISTING SESSION
// =================================

async function checkSession() {
  const { data } = await supabaseClient.auth.getSession();

  if (data.session) {
    openChat(data.session.user);
  }
}

checkSession();
