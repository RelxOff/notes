
<div class="error-wrapper">
  <div class="error-card">
    <h1>404 - not found</h1>
    <h2>whoopsie</h2>
    <p>
      nothing to see here
    </p>
    <div class="meme-container">
      <img 
        src="/src/images/404-meme.jpg" 
        alt="404 meme" 
        class="meme-img"
      />
    </div>
    <a href="/" class="home-button">
      home
    </a>
  </div>
</div>

<style>
  /*style is with ai (--> idc about looks, not a designer)*/
  :global(body, html) {
    margin: 0;
    padding: 0;
    overflow: hidden;
  }

  .error-wrapper {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
    width: 100vw;
    background-color: #1a1a1a; 
    font-family: 'Open Sans', sans-serif;
    color: white;
  }

  .error-card {
    text-align: center;
    padding: 1.5rem;
    max-width: 90%;
    max-height: 95vh;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  h1 { 
    font-size: 4rem; 
    margin: 0; 
    color: red; 
    line-height: 1;
  }

  h2 { margin: 0.5rem 0; font-size: 1.5rem; }

  p { margin: 0.5rem 0; color: #ccc; }

  .meme-container {
    margin: 1rem 0;
    border-radius: 8px;
    border: 2px solid #333;
    overflow: hidden;
    max-height: 50vh; 
    display: flex;
    justify-content: center;
  }

  .meme-img {
    max-width: 100%;
    max-height: 50vh;
    object-fit: contain;
  }

  .home-button {
    display: inline-block;
  background-color: #5865F2;
  color: #ffffff;
    padding: 10px 20px;
    text-decoration: none;
    border-radius: 6px;
    font-weight: bold;
    margin-top: 1rem;
    transition: transform 0.2s, background 0.3s;
  }

  .home-button:hover {
    background-color: #4752c4;
    box-shadow: 0 0 15px rgba(88, 101, 242, 0.4);
  }
</style>