<script lang="ts">
  import { goto } from '$app/navigation';
  // var runes
  let email = $state("");
  let password = $state("");
  let loading = $state(false);
  let errorMessage = $state(""); // error message oly shows if an error exists
  let showPassword = $state(false); // toggle visability

  function toggleVisibility() {
    // false --> true | true --> false
    showPassword = !showPassword;
  }

  async function handleLogin(event: SubmitEvent) {
    // prevents reloading page directly after button click
    event.preventDefault();
    loading = true;
    errorMessage = "";
    
    try {
      console.log("login");
      // auth
      const response = await fetch('http://localhost:3000/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: email, 
          password: password
          })
      });
      const result = await response.json();
      console.log(result)
      if (response.ok){
        // simulate delay so everything is sync
        await new Promise(resolve => setTimeout(resolve, 1000));
        goto("../uploader");
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      errorMessage = "incomplete/ wrong login data | try again " + error;
    } finally {
      loading = false;
    }
  }
</script>

<div class="login-wrapper">
  <div class="login-card">
    <h2>login</h2>
    <p class="subtitle">welcome to notes</p>
    <form onsubmit={handleLogin}>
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
      <div class="form-group">
        <label for="password">password</label>
        <div class="input-wrapper">
          <input 
            type={showPassword ? "text" : "password"} 
            id="password" 
            name="password"
            autocomplete="current-password"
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
      {#if errorMessage}
        <p class="error">{errorMessage}</p>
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
      <span>no account? ( ͝סּ ͜ʖ͡סּ)</span>
      <a href="/register" class="nav-link">register</a>
    </div>
  </div>
</div>


<style>
  /*style is with ai (--> idc about looks, not a designer)*/
  .form-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    position: relative; 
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
    height: 40px;
    width: 30px;
    z-index: 10;
    margin-top: 0rem;
  }
  .input-wrapper {
    position: relative;
    width: 100%;
    display: flex;
    align-items: center;
  }
  .login-wrapper { 
    display: flex;
    justify-content: center;
    align-items: center;
    flex: 1; 
    width: 100%;
    min-height: min-content;
    padding: 1rem;
    box-sizing: border-box; 
  }
  .login-card {
    background-color: var(--willow-surface);
    padding: 2rem; 
    border-radius: 12px;
    border: 1px solid var(--willow-border);
    width: 100%;
    max-width: 32rem; 
    box-sizing: border-box;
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
  label {
    font-size: 0.85rem;
    font-weight: 500;
    color: #aaa;
  }
  input {
    background-color: var(--willow-bg);
    border: 1px solid var(--willow-border);
    color: var(--willow-text);
    padding: 0.75rem;
    padding-right: 45px;
    border-radius: 6px;
    font-size: 1rem;
    transition: border-color 0.2s;
    width: 100%;
    box-sizing: border-box;
  }
  input:focus {
    outline: none;
    border-color: var(--willow-accent);
  }
  button {
    width: 100%;
    padding: 0.75rem;
    background-color: var(--willow-accent);
    color: white;
    border: none;
    border-radius: 6px;
    font-size: 1rem;
    font-weight: bold;
    cursor: pointer;
    transition: opacity 0.2s;
    margin-top: 1rem;
  }
  button:hover:not(:disabled) {
    opacity: 0.9;
  }
  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .error {
    color: #ff6b6b;
    font-size: 0.85rem;
    margin-bottom: 1rem;
    text-align: center;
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