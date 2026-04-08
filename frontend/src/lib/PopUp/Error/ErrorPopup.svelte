<script lang="ts">
	import { errorPopup } from '$lib/PopUp/Error/errorStore';
	import { fade, scale } from 'svelte/transition';

	function closePopup() {
		errorPopup.set({ show: false, title: '', message: '', retryIn: 0, isRetry: false });
	}
</script>

{#if $errorPopup.show}
	<div 
		class="popup-overlay" 
		transition:fade={{ duration: 250 }}
		role="presentation"
	>
		<div 
			class="popup-card" 
			transition:scale={{ duration: 200, start: 0.95 }} 
			role="alertdialog" 
			aria-modal="true"
		>
			<h2 class="popup-title">{$errorPopup.title || 'error'}</h2>
			<p class="popup-message">
				{$errorPopup.message}
			</p>
			{#if $errorPopup.retryIn > 0}
				<div class="retry-container">
					<p>restarting in <strong>{$errorPopup.retryIn}s</strong></p>
				</div>
			{/if}
			
      <div class="popup-actions">
      	<button 
      		type="button" 
      		class="btn-dismiss" 
      		onclick={closePopup}
      		disabled={$errorPopup.isRetry && $errorPopup.retryIn > 0}
      	>
      		{#if $errorPopup.isRetry && $errorPopup.retryIn > 0}
      			locked ({$errorPopup.retryIn}s)
      		{:else}
      			dismiss
      		{/if}
      	</button>
      </div>
		</div>
	</div>
{/if}

<style>
	.popup-overlay {
		position: fixed;
		inset: 0;
		background-color: rgba(0, 0, 0, 0.85);
		backdrop-filter: blur(12px); 
		display: flex;
		justify-content: center;
		align-items: center;
		z-index: 1000001; 
	}
	.popup-card {
		background: var(--willow-surface);
		padding: 2.5rem;
		border-radius: 12px;
		border: 1px solid rgba(255, 68, 68, 0.3);
		max-width: 420px;
		width: 90%;
		text-align: center;
		box-shadow: 0 30px 60px rgba(0, 0, 0, 0.6);
	}
	.popup-title {
		color: #ff4444;
		margin: 0 0 1rem 0;
		font-size: 1.6rem;
		letter-spacing: -0.02em;
	}
	.popup-message {
		color: var(--willow-text);
		margin-bottom: 2rem;
		line-height: 1.6;
		opacity: 0.9;
	}
	.retry-container {
		background: rgba(255, 68, 68, 0.05);
		border-radius: 8px;
		padding: 1.5rem;
		margin-bottom: 2rem;
		border: 1px solid rgba(255, 68, 68, 0.1);
	}
	.retry-container p {
		margin: 0.5rem 0;
		font-size: 0.95rem;
		color: #ff4444;
	}
	.btn-dismiss {
		background-color: transparent;
		color: #666;
		border: 1px solid var(--willow-border);
		padding: 0.7rem 1.5rem;
		border-radius: 6px;
		cursor: pointer;
		font-weight: 500;
		transition: all 0.2s;
	}
  .btn-dismiss:disabled {
		cursor: not-allowed;
		opacity: 0.5;
		filter: grayscale(1);
	}
	.btn-dismiss:hover {
		color: var(--willow-text);
		border-color: #666;
	}
</style>