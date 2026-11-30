/**
 * ORACELIS Paginated Reading
 * Handles page navigation, tier gating, printing
 */

let currentPage = 0;
let pages = [];
let userTier = 'free';
let userName = 'Seeker';
let northNode = '';
let southNode = '';

document.addEventListener('DOMContentLoaded', function() {
  createStarField();
  loadReading();
  setupEventListeners();
  // Exit intent removed - we now send reading to email
});

function createStarField() {
  const c = document.getElementById('starfield');
  if (!c) return;
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('div');
    s.className = 'star';
    s.style.left = `${Math.random()*100}%`;
    s.style.top = `${Math.random()*100}%`;
    s.style.width = `${Math.random()*2+1}px`;
    s.style.height = s.style.width;
    s.style.setProperty('--opacity', Math.random()*0.5+0.2);
    s.style.setProperty('--duration', `${Math.random()*3+2}s`);
    s.style.setProperty('--delay', `${Math.random()*5}s`);
    c.appendChild(s);
  }
}

// Escape a value before it's ever placed into innerHTML. The user's own
// first name is the one piece of user-supplied text that flows into the
// reading content, so it must never be trusted as-is.
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Meta Pixel: one-time Purchase event right after a verified Stripe
// payment. The `purchased` (cents) and `currency` params are appended by
// /api/verify-payment, which only runs after Stripe confirms `paid`, so
// the event reflects real money. They are stripped from the URL right
// after firing, so a refresh, a revisit, or a shared link never re-fires.
function firePurchaseEvent(params, tier) {
  const cents = parseInt(params.get('purchased'), 10);
  const currency = (params.get('currency') || 'USD').toUpperCase();
  if (!cents || cents <= 0) return;
  if (tier !== 'tier1' && tier !== 'tier2') return;
  params.delete('purchased');
  params.delete('currency');
  const query = params.toString();
  const clean = window.location.pathname + (query ? '?' + query : '') + window.location.hash;
  window.history.replaceState({}, '', clean);
  if (typeof fbq === 'function') {
    fbq('track', 'Purchase', { value: cents / 100, currency });
  }
}

async function loadReading() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');  
  // If we have a token, verify it server-side
  if (token) {
    try {
      const response = await fetch('/api/verify-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });
      
      const data = await response.json();
      
      if (data.valid) {
        userName = data.name || 'Seeker';
        userTier = data.tier || 'free';
        const dob = data.dob;
        const email = data.email || null;
        const version = parseInt(data.version) || getRandomVersion();
        
        // Store for potential upgrades
        window.readingUserData = { name: userName, dob, email, version };

        // One-time Purchase event if this load follows a Stripe payment
        firePurchaseEvent(params, userTier);

        return initializeReading(dob, version, email, token);
      }
    } catch (e) {
      console.error('Token verification failed:', e);
    }
  }
  
  // Fallback to URL params (free tier or local testing)
  userName = params.get('name') || 'Seeker';
  const dob = params.get('dob');
  const email = params.get('email');
  userTier = params.get('tier') || 'free';
  const version = parseInt(params.get('v')) || getRandomVersion();
  
  // Store for potential upgrades
  window.readingUserData = { name: userName, dob, version, email };
  
  if (!dob) {
    showError('Missing birth date');
    return;
  }
  
  initializeReading(dob, version, email, null);
}

function initializeReading(dob, version, email, token) {
  if (!dob) {
    showError('Missing birth date');
    return;
  }
  
  // Calculate which reading to show (internally uses nodes, but user never sees this)
  const nodes = calculateNodes(dob);
  if (!nodes) {
    showError('Could not generate your reading');
    return;
  }
  
  // Store node for email
  const nodeSign = nodes.northNode;
  
  // Get reading content. nodeReadings is keyed by the SOUTH node sign: each
  // template opens with the strength the person already has (e.g. the
  // "aries" template is the independent one learning to let others in,
  // titled "The Collaborator's Path" = North Node Libra). Keying by
  // northNode would show everyone the opposite theme.
  const reading = getNodeReading(nodes.southNode, version);
  if (!reading || !reading.pages || reading.pages.length === 0) {
    const fallbackReading = getNodeReading('gemini', version);
    if (fallbackReading && fallbackReading.pages.length > 0) {
      pages = fallbackReading.pages;
    } else {
      showError('Reading not available');
      return;
    }
  } else {
    pages = reading.pages;
  }
  
  // Personalize content. userName came from a URL param or a Stripe
  // metadata field, both attacker-influenceable, so it's escaped before
  // ever landing in content that gets rendered via innerHTML.
  const safeName = escapeHtml(userName);
  pages = pages.map(page => ({
    ...page,
    content: page.content.replace(/{NAME}/g, safeName)
  }));
  
  // Setup UI
  document.getElementById('node-badge').textContent = `Your Personal Reading`;
  document.getElementById('print-name').textContent = userName;
  
  // Build progress dots
  buildProgressDots();
  
  // Build print content
  buildPrintContent();
  
  // Show modal
  document.getElementById('loading').style.display = 'none';
  document.getElementById('reading-modal').style.display = 'flex';
  
  // Show the first page — unless this visit came from an email's "unlock"
  // link (?goto=paywall), in which case skip straight to the first locked
  // page instead of making them click back through content they already
  // read in the email.
  const startParams = new URLSearchParams(window.location.search);
  if (startParams.get('goto') === 'paywall') {
    const firstLockedIndex = pages.findIndex(p => isPageLocked(p.tier));
    showPage(firstLockedIndex !== -1 ? firstLockedIndex : 0);
  } else {
    showPage(0);
  }

  // Track
  if (typeof trackReadingView === 'function') {
    trackReadingView(userTier, 'reading');
  }

  // Send reading to email (all tiers, in background)
  if (email) {
    sendReadingToEmail(email, dob, nodeSign, userTier, version, token);
  }
}

async function sendReadingToEmail(email, dob, nodeSign, tier, version, token) {
  try {
    // Collect pages based on tier
    let accessiblePages;
    if (tier === 'tier2') {
      // Full access - all pages
      accessiblePages = pages;
    } else if (tier === 'tier1') {
      // Tier 1 - free + tier1 pages
      accessiblePages = pages.filter(p => p.tier === 'free' || p.tier === 'tier1');
    } else {
      // Free - only free pages
      accessiblePages = pages.filter(p => p.tier === 'free');
    }
    
    // Send raw title/content pairs, not pre-built HTML — the server escapes
    // and formats them itself so a direct API call can't inject arbitrary
    // markup into an email sent from our domain.
    const emailPages = accessiblePages.map(p => ({ title: p.title, content: p.content }));

    const response = await fetch('/api/send-reading', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: userName,
        email,
        dob,
        tier,
        version,
        token: token || undefined,
        pages: emailPages,
        nodeSign: nodeSign.charAt(0).toUpperCase() + nodeSign.slice(1)
      })
    });
    
    if (response.ok) {
      showEmailConfirmation();
    }
  } catch (error) {
    console.error('Failed to send email:', error);
    // Fail silently - user still has reading on screen
  }
}

function showEmailConfirmation() {
  const badge = document.getElementById('node-badge');
  if (badge) {
    const originalText = badge.textContent;
    badge.innerHTML = '✓ Reading sent to your email';
    badge.style.color = '#7dd87d';
    
    // Revert after 4 seconds
    setTimeout(() => {
      badge.textContent = originalText;
      badge.style.color = '';
    }, 4000);
  }
}

function buildProgressDots() {
  const container = document.getElementById('progress-dots');
  container.innerHTML = '';
  
  pages.forEach((page, i) => {
    const dot = document.createElement('button');
    dot.className = 'progress-dot';
    dot.setAttribute('aria-label', `Page ${i + 1}: ${page.title}`);
    
    // Check if locked
    const isLocked = isPageLocked(page.tier);
    if (isLocked) {
      dot.classList.add('locked');
    }
    
    dot.addEventListener('click', () => {
      if (!isLocked) {
        showPage(i);
      }
    });
    
    container.appendChild(dot);
  });
}

function buildPrintContent() {
  const container = document.getElementById('print-content');
  let html = '';
  
  pages.forEach(page => {
    // Only include pages the user has access to
    if (!isPageLocked(page.tier)) {
      html += `
        <div class="print-content-section">
          <h3>${page.title}</h3>
          ${formatContent(page.content)}
        </div>
      `;
    }
  });
  
  container.innerHTML = html;
}

function showPage(index) {
  if (index < 0 || index >= pages.length) return;
  
  currentPage = index;
  const page = pages[index];
  const isLocked = isPageLocked(page.tier);
  
  // Update page indicator
  document.getElementById('page-indicator').textContent = `${index + 1} of ${pages.length}`;
  document.getElementById('page-title').textContent = page.title;
  
  // Track page view
  if (typeof trackReadingPage === 'function') trackReadingPage(index + 1, page.title);
  
  // Update content
  const contentEl = document.getElementById('page-content');
  const isSoftPreview = !isLocked && page.tier === 'free' &&
    index === getLastFreePageIndex() && index < pages.length - 1;

  if (isSoftPreview) {
    const previewText = getPreviewContent(page.content);
    contentEl.innerHTML = `
      <div class="content-fade-wrapper">${formatContent(previewText)}</div>
      <div class="soft-lock-nudge">
        <p class="soft-lock-nudge-text">Your reading continues — the rest unlocks with the Full Current State Reading or the Complete Reading.</p>
        <button type="button" class="btn btn-primary soft-lock-continue-btn" id="soft-lock-continue">Continue Reading →</button>
      </div>
    `;
    if (typeof trackSoftPaywallView === 'function') trackSoftPaywallView(page.title);
    const continueBtn = document.getElementById('soft-lock-continue');
    if (continueBtn) {
      continueBtn.addEventListener('click', () => {
        if (typeof trackSoftPaywallClick === 'function') trackSoftPaywallClick(page.title);
        showPage(currentPage + 1);
      });
    }
  } else {
    contentEl.innerHTML = formatContent(page.content);
  }

  // Scroll to top of content
  document.querySelector('.reading-content-area').scrollTop = 0;
  
  // Handle locked state
  const lockedOverlay = document.getElementById('locked-overlay');
  if (isLocked) {
    lockedOverlay.style.display = 'flex';
    updateLockedUI(page.tier, page.title);
    // Track paywall view
    if (typeof trackPaywallView === 'function') trackPaywallView(page.tier);
  } else {
    lockedOverlay.style.display = 'none';
  }
  
  // Update progress dots
  document.querySelectorAll('.progress-dot').forEach((dot, i) => {
    dot.classList.remove('active', 'completed');
    if (i === currentPage) {
      dot.classList.add('active');
    } else if (i < currentPage && !isPageLocked(pages[i].tier)) {
      dot.classList.add('completed');
    }
  });
  
  // Update nav buttons
  document.getElementById('prev-btn').disabled = currentPage === 0;
  
  const nextBtn = document.getElementById('next-btn');
  if (currentPage === pages.length - 1) {
    nextBtn.innerHTML = '🖨️ Print Reading';
  } else {
    nextBtn.innerHTML = 'Next <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>';
  }
}

// Index of the last page still on the free tier (the soft-preview teaser page)
function getLastFreePageIndex() {
  let lastIndex = -1;
  pages.forEach((p, i) => { if (p.tier === 'free') lastIndex = i; });
  return lastIndex;
}

// Trim a free page's content for the soft-preview teaser, keeping roughly half
function getPreviewContent(fullText) {
  const paragraphs = fullText.split('\n\n').filter(p => p.trim().length > 0);
  if (paragraphs.length <= 2) return fullText; // too short to meaningfully trim
  const keepCount = Math.max(2, Math.ceil(paragraphs.length * 0.5));
  return paragraphs.slice(0, keepCount).join('\n\n');
}

function isPageLocked(tier) {
  if (tier === 'free') return false;
  if (tier === 'tier1' && (userTier === 'tier1' || userTier === 'tier2')) return false;
  if (tier === 'tier2' && userTier === 'tier2') return false;
  return true;
}

function updateLockedUI(requiredTier, nextTitle) {
  const titleEl = document.getElementById('locked-title');
  const descEl = document.getElementById('locked-description');
  const pricingEl = document.getElementById('locked-pricing');

  // Name the exact section the reader just tried to open. It converts
  // better than a generic line, and the title is already on the page
  // object, so this stays truthful for every locked section.
  const nextLine = nextTitle ? `Next in your reading: ${nextTitle}.` : '';
  const trustLine = `<p class="locked-trust">Instant access after checkout. Yours to keep, to read or print anytime. Covered by the 7-day guarantee.</p>`;

  if (requiredTier === 'tier1') {
    titleEl.textContent = 'Continue Your Reading';
    descEl.textContent = nextLine || 'Discover how to work with your patterns.';

    pricingEl.innerHTML = `
      <div class="pricing-options">
      <div class="pricing-option">
        <div class="pricing-option-header">
          <span class="pricing-option-name">Full Current State Reading</span>
          <span class="pricing-option-price">$29</span>
        </div>
        <ul class="pricing-option-features">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>Your hidden strengths</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>What keeps you stuck</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>Action steps</li>
        </ul>
        <button class="btn btn-secondary unlock-btn" onclick="handleUpgrade('tier1')">Unlock $29</button>
      </div>
      
      <div class="pricing-option recommended">
        <div class="pricing-option-header">
          <span class="pricing-option-name">Complete Reading</span>
          <span class="pricing-option-price">$49</span>
        </div>
        <ul class="pricing-option-features">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>Everything above</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>Success code</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>Blessing blockers</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>Alignment mantra</li>
        </ul>
        <button class="btn btn-primary unlock-btn" onclick="handleUpgrade('tier2')">Get Complete</button>
      </div>
      </div>

      <button class="maybe-later-btn" onclick="handleMaybeLater()">Maybe Later</button>
      ${trustLine}
    `;
  } else if (requiredTier === 'tier2') {
    titleEl.textContent = 'Unlock Your Success Code';
    descEl.textContent = nextLine || 'Get the complete picture.';

    pricingEl.innerHTML = `
      <div class="pricing-options">
      <div class="pricing-option recommended">
        <div class="pricing-option-header">
          <span class="pricing-option-name">Complete Reading</span>
          <span class="pricing-option-price">$20</span>
        </div>
        <ul class="pricing-option-features">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>Success code</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>Blessing blockers</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>Alignment mantra</li>
        </ul>
        <button class="btn btn-primary unlock-btn" onclick="handleUpgrade('upgrade')">Unlock $20</button>
      </div>
      </div>

      <button class="maybe-later-btn" onclick="handleMaybeLater()">Maybe Later</button>
      ${trustLine}
    `;
  }
}

function handleMaybeLater() {
  // Track the decline
  if (typeof trackPaywallDeclined === 'function') {
    trackPaywallDeclined(userTier);
  }
  
  // Find last free page
  let lastFreePage = 0;
  for (let i = 0; i < pages.length; i++) {
    if (pages[i].tier === 'free') {
      lastFreePage = i;
    } else if (pages[i].tier === 'tier1' && userTier === 'tier1') {
      lastFreePage = i;
    } else {
      break;
    }
  }
  
  showPage(lastFreePage);
}

function handleUpgrade(tier) {
  if (typeof trackUpgradeClick === 'function') {
    trackUpgradeClick(tier, 'reading_modal');
  }
  if (typeof openCheckout === 'function') {
    openCheckout(tier);
  }
}

function formatContent(text) {
  // Convert line breaks to paragraphs
  let html = text
    .split('\n\n')
    .map(p => {
      // Check for bullet points
      if (p.includes('•')) {
        const lines = p.split('\n');
        const bullets = lines.filter(l => l.trim().startsWith('•'));
        const nonBullets = lines.filter(l => !l.trim().startsWith('•'));
        
        let result = '';
        if (nonBullets.length > 0) {
          result += `<p>${nonBullets.join(' ')}</p>`;
        }
        if (bullets.length > 0) {
          result += '<ul>' + bullets.map(b => `<li>${b.replace('•', '').trim()}</li>`).join('') + '</ul>';
        }
        return result;
      }
      return `<p>${p.replace(/\n/g, '<br>')}</p>`;
    })
    .join('');
  
  // Bold text between **
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  return html;
}

function setupEventListeners() {
  // Navigation
  document.getElementById('prev-btn').addEventListener('click', () => {
    if (currentPage > 0) {
      showPage(currentPage - 1);
    }
  });
  
  document.getElementById('next-btn').addEventListener('click', () => {
    if (currentPage < pages.length - 1) {
      const nextPage = pages[currentPage + 1];
      showPage(currentPage + 1);
    } else {
      // Last page - print
      handlePrint();
    }
  });
  
  // Print button
  document.getElementById('print-btn').addEventListener('click', handlePrint);
  
  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' && currentPage > 0) {
      showPage(currentPage - 1);
    } else if (e.key === 'ArrowRight' && currentPage < pages.length - 1) {
      showPage(currentPage + 1);
    }
  });
}

function handlePrint() {
  if (typeof trackPrintClick === 'function') {
    trackPrintClick();
  }
  
  // Populate print view with accessible content
  const printContent = document.getElementById('print-content');
  const printName = document.getElementById('print-name');
  
  // Set user name
  printName.textContent = userName || 'Seeker';
  
  // Build print content from all accessible pages
  let html = '';
  pages.forEach((page, index) => {
    // Only include pages user has access to
    const canAccess = page.tier === 'free' || 
                      (page.tier === 'tier1' && (userTier === 'tier1' || userTier === 'tier2')) ||
                      (page.tier === 'tier2' && userTier === 'tier2');
    
    if (canAccess) {
      // page.content already has {NAME} substituted (with the name
      // HTML-escaped) back in initializeReading(), so it doesn't need to be
      // redone here — doing it again would also mean using the raw,
      // unescaped userName, which is attacker-influenceable.
      const formattedContent = formatContent(page.content);

      html += `
        <div class="print-content-section">
          <h3>${page.title}</h3>
          <div>${formattedContent}</div>
        </div>
      `;
    }
  });
  
  printContent.innerHTML = html;
  
  // Trigger print
  window.print();
}

function showError(message) {
  document.getElementById('loading').innerHTML = `
    <p style="color: var(--aurora-pink);">${message}</p>
    <p><a href="index.html" style="color: var(--gold-shimmer);">Return to home</a></p>
  `;
}
