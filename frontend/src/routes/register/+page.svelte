<script lang="ts">
  import { goto } from '$app/navigation';

  // var runes
  let username = $state("");
  let email = $state("");
  let password = $state("");
  let confirmPassword = $state("");
  let loading = $state(false);
  let errorMessage = $state(""); // error message oly shows if an error exists
  let showPassword = $state(false); // toggle visability in password 
  let showConfirm = $state(false); // toggle visability in confirm 

  function toggleVisibility() {
    // false --> true | true --> false
    showPassword = !showPassword;
  }

  async function handleRegister(event: SubmitEvent) {
    // prevents reloading page directly after button click
    event.preventDefault();

    // check if passwords match
    if (password !== confirmPassword) {
      errorMessage = "passwords dont match";
      return;
    }

    loading = true;
    errorMessage = "";

    try {
      const response = await fetch('http://localhost:3000/auth/register', {
        method: 'POST',
        credentials: "include",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: email, 
          password: password,
          username: username 
        })
      });
      const result = await response.json();
      console.log(result);
      if (response.ok) {
        // simulate delay so everything is sync
        await new Promise(resolve => setTimeout(resolve, 1500));
        goto('/login');
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      errorMessage = "server error | try again later" + error;
    } finally {
      loading = false;
    }
  }
</script>

<div class="register-wrapper">
  <div class="register-card">
    <h2>create account</h2>
    <p class="subtitle">( ͝סּ ͜ʖ͡סּ)</p>
    <form onsubmit={handleRegister}>
      <div class="form-group">
        <label for="username">username</label>
        <input 
          type="text" 
          id="username" 
          autocomplete="username"
          bind:value={username} 
          placeholder="name" 
          required 
        />
      </div>
      <div class="form-group">
        <label for="email">e-mail</label>
        <input 
          type="email" 
          id="email" 
          autocomplete="email"
          bind:value={email} 
          placeholder="name@example.com" 
          required 
        />
      </div>
      <div class="form-group-row">
        <div class="form-group">
          <label for="password">password</label>
          <div class="input-wrapper">
            <input 
              type={showPassword ? "text" : "password"} 
              id="password" 
              autocomplete="new-password"
              bind:value={password} 
              placeholder="••••••••" 
              required 
            />
            <button type="button" onclick={toggleVisibility} class="toggle-btn">
              {#if showPassword}
                🙈
              {:else}
                👁️
              {/if}
            </button>
          </div>
        </div>
        <div class="form-group">
          <label for="confirm">confirm</label>
          <div class="input-wrapper">
            <input 
              type={showConfirm ? "text" : "password"} 
              id="confirm" 
              autocomplete="new-password"
              bind:value={confirmPassword} 
              placeholder="••••••••" 
              required 
            />
            <button type="button" onclick={toggleVisibility} class="toggle-btn">
              {#if showPassword}
                🙈
              {:else}
                👁️
              {/if}
            </button>
          </div>
        </div>
      </div>
      {#if errorMessage}
        <p class="error-msg">{errorMessage}</p>
      {/if}
      <button type="submit" disabled={loading}>
        {#if loading}
          loading...
        {:else}
          login
        {/if}
      </button>
    </form>
    
    <div class="auth-footer">
      <span>got account?</span>
      <a href="/login" class="nav-link">login</a>
    </div>
  </div>
</div>

<style>
  /*style is with ai (--> idc about looks, not a designer)*/
  .register-wrapper {
    display: flex;
    justify-content: center;
    align-items: center;
    flex: 1;
    width: 100%;
    min-height: min-content;
    padding: 1rem;
    box-sizing: border-box;
  }
  .register-card {
    background-color: var(--willow-surface);
    padding: 2rem;
    border-radius: 12px;
    border: 1px solid var(--willow-border);
    width: 100%;
    max-width: 38rem; 
    box-sizing: border-box;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
  }
  h2 {
    margin: 0 0 0.5rem 0;
    color: var(--willow-text);
    text-align: center;
  }
  .subtitle {
    color: #888;
    font-size: 0.9rem;
    text-align: center;
    margin-bottom: 2rem;
  }

  .form-group {
    margin-bottom: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .input-wrapper {
    position: relative;
    width: 100%;
    display: flex;
    align-items: center;
  }

  .toggle-btn {
    position: absolute;
    right: 10px;
    background: none;
    border: none;
    cursor: pointer;
    font-size: 1.2rem;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    width: 30px;
    z-index: 10;
  }

  .form-group-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }
  @media (max-width: 480px) {
    .form-group-row {
      grid-template-columns: 1fr;
    }
  }

  label {
    font-size: 0.85rem;
    color: #aaa;
  }
  input {
    background-color: var(--willow-bg);
    border: 1px solid var(--willow-border);
    color: var(--willow-text);
    padding: 0.75rem;
    padding-right: 40px;
    border-radius: 6px;
    font-size: 1rem;
    width: 100%;
    box-sizing: border-box;
  }
  input:focus {
    outline: none;
    border-color: var(--willow-accent);
  }
  button[type="submit"] {
    width: 100%;
    padding: 0.85rem;
    background-color: var(--willow-accent);
    color: white;
    border: none;
    border-radius: 6px;
    font-size: 1rem;
    font-weight: bold;
    cursor: pointer;
    margin-top: 1rem;
    transition: transform 0.1s, opacity 0.2s;
  }
  button:active {
    transform: scale(0.98);
  }
  button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .error-msg {
    color: #ff6b6b;
    font-size: 0.85rem;
    text-align: center;
    margin-bottom: 1rem;
  }
  .auth-footer {
    margin-top: 1.5rem;
    text-align: center;
    font-size: 0.85rem;
    color: #888;
  }
  .auth-footer .nav-link {
    color: var(--willow-accent);
    text-decoration: none;
    margin-left: 0.5rem;
  }
</style>