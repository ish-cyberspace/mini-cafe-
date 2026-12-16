(() => {
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        root.classList.add('js');
        const observer = new IntersectionObserver((entries, currentObserver) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('aos-animate');
                currentObserver.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -100px 0px', threshold: 0.1 });

        document.querySelectorAll('[data-aos]').forEach((element) => observer.observe(element));
    }

    const announcementBar = document.getElementById('announcement-bar');
    const navigation = document.getElementById('main-navigation');
    document.getElementById('dismiss-announcement').addEventListener('click', () => {
        announcementBar.remove();
        navigation.classList.remove('top-10');
        navigation.classList.add('top-0');
    });

    const mobileMenu = document.getElementById('mobile-menu');
    const mobileMenuToggle = document.getElementById('toggle-mobile-menu');
    const mobileMenuIcon = document.getElementById('mobile-menu-icon');

    function setMobileMenuOpen(isOpen) {
        mobileMenu.classList.toggle('hidden', !isOpen);
        mobileMenuToggle.setAttribute('aria-expanded', String(isOpen));
        mobileMenuToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
        mobileMenuIcon.classList.toggle('fa-bars', !isOpen);
        mobileMenuIcon.classList.toggle('fa-times', isOpen);
    }

    mobileMenuToggle.addEventListener('click', () => {
        setMobileMenuOpen(mobileMenuToggle.getAttribute('aria-expanded') !== 'true');
    });
    mobileMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setMobileMenuOpen(false));
    });

    const menuFilterGroup = document.getElementById('menu-category-filters');
    const menuCards = Array.from(document.querySelectorAll('#menu-cards [data-menu-category]'));
    const menuFilterStatus = document.getElementById('menu-filter-status');
    const menuResultsHeading = document.getElementById('menu-results-heading');
    const menuResultsCount = document.getElementById('menu-results-count');

    menuFilterGroup.addEventListener('click', (event) => {
        if (!(event.target instanceof Element)) return;
        const selectedButton = event.target.closest('[data-menu-filter]');
        if (!(selectedButton instanceof HTMLButtonElement)) return;

        const selectedCategory = selectedButton.dataset.menuFilter;
        let visibleCount = 0;
        menuFilterGroup.querySelectorAll('[data-menu-filter]').forEach((button) => {
            const isSelected = button === selectedButton;
            button.setAttribute('aria-pressed', String(isSelected));
            button.classList.toggle('bg-amber-600', isSelected);
            button.classList.toggle('text-white', isSelected);
            button.classList.toggle('bg-white', !isSelected);
            button.classList.toggle('text-amber-700', !isSelected);
            button.classList.toggle('hover:bg-amber-50', !isSelected);
        });

        menuCards.forEach((card) => {
            const isVisible = selectedCategory === 'all' || card.dataset.menuCategory === selectedCategory;
            card.hidden = !isVisible;
            if (isVisible) visibleCount += 1;
        });

        const categoryLabel = selectedButton.textContent.trim();
        const categoryHeading = selectedCategory === 'all' ? 'All items' : categoryLabel;
        const itemLabel = visibleCount === 1 ? 'item' : 'items';
        menuResultsHeading.textContent = categoryHeading;
        menuResultsCount.textContent = `${visibleCount} ${itemLabel}`;
        menuFilterStatus.textContent = selectedCategory === 'all'
            ? `Showing all ${visibleCount} menu ${itemLabel}.`
            : `Showing ${visibleCount} ${itemLabel} in ${categoryLabel}.`;
    });

    const cart = new Map();
    const cartOverlay = document.getElementById('cart-overlay');
    const cartDialog = document.getElementById('cart-dialog');
    const cartItems = document.getElementById('cart-items');
    const cartCount = document.getElementById('cart-count');
    const cartSubtotal = document.getElementById('cart-subtotal');
    const cartDiscount = document.getElementById('cart-discount');
    const discountRow = document.getElementById('discount-row');
    const discountMessage = document.getElementById('discount-message');
    const cartTotal = document.getElementById('cart-total');
    const checkoutButton = document.getElementById('checkout-cart');
    const clearCartButton = document.getElementById('clear-cart');
    const cartOrderForm = document.getElementById('cart-order-form');
    const orderName = document.getElementById('order-name');
    const orderFulfilment = document.getElementById('order-fulfilment');
    const deliveryFields = document.getElementById('delivery-fields');
    const deliveryAddress = document.getElementById('delivery-address');
    const orderNotes = document.getElementById('order-notes');
    const cartFormStatus = document.getElementById('cart-form-status');
    const cartNotice = document.getElementById('cart-notice');
    let lastFocusedElement = null;
    let noticeTimeout;

    function formatRupees(amount) {
        return `Rs ${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
    }

    function getCartSummary() {
        const subtotal = Array.from(cart.values()).reduce((sum, item) => sum + item.price * item.quantity, 0);
        const discount = subtotal >= 1500 ? subtotal * 0.05 : 0;
        return { subtotal, discount, total: subtotal - discount };
    }

    function updateFulfilment() {
        const isDelivery = orderFulfilment.value === 'delivery';
        deliveryFields.classList.toggle('hidden', !isDelivery);
        deliveryAddress.required = isDelivery;
        deliveryFields.setAttribute('aria-hidden', String(!isDelivery));
        document.getElementById('delivery-label').textContent = isDelivery ? 'Home delivery' : 'Pickup';
        document.getElementById('delivery-cost').textContent = isDelivery ? 'Free within 2 km' : 'Free';
        cartFormStatus.textContent = '';
    }

    function showCartNotice(message) {
        cartNotice.textContent = message;
        cartNotice.classList.remove('hidden');
        window.clearTimeout(noticeTimeout);
        noticeTimeout = window.setTimeout(() => cartNotice.classList.add('hidden'), 2500);
    }

    function renderCart() {
        cartItems.replaceChildren();
        let itemCount = 0;

        if (cart.size === 0) {
            const emptyMessage = document.createElement('p');
            emptyMessage.className = 'py-12 text-center text-gray-500';
            emptyMessage.textContent = 'Your cart is empty. Add something tasty from the menu!';
            cartItems.appendChild(emptyMessage);
        }

        cart.forEach((item, name) => {
            itemCount += item.quantity;

            const row = document.createElement('article');
            row.className = 'flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white p-2.5 sm:gap-3 sm:p-3';

            const details = document.createElement('div');
            details.className = 'min-w-0 flex-1';
            const itemName = document.createElement('h3');
            itemName.className = 'break-words font-semibold text-gray-800';
            itemName.textContent = name;
            const price = document.createElement('p');
            price.className = 'mt-1 text-sm text-gray-600';
            price.textContent = `${formatRupees(item.price)} × ${item.quantity} = ${formatRupees(item.price * item.quantity)}`;
            details.append(itemName, price);

            const actions = document.createElement('div');
            actions.className = 'flex shrink-0 items-center gap-1';
            const controls = document.createElement('div');
            controls.className = 'flex items-center rounded-full border border-amber-200';
            const decrease = document.createElement('button');
            decrease.type = 'button';
            decrease.dataset.cartAction = 'decrease';
            decrease.dataset.name = name;
            decrease.className = 'h-9 w-9 rounded-full text-gray-700 transition hover:bg-amber-50';
            decrease.setAttribute('aria-label', `Decrease ${name} quantity`);
            decrease.textContent = '−';
            const quantity = document.createElement('span');
            quantity.className = 'min-w-6 text-center text-sm font-semibold';
            quantity.textContent = item.quantity;
            const increase = document.createElement('button');
            increase.type = 'button';
            increase.dataset.cartAction = 'increase';
            increase.dataset.name = name;
            increase.className = 'h-9 w-9 rounded-full text-gray-700 transition hover:bg-amber-50';
            increase.setAttribute('aria-label', `Increase ${name} quantity`);
            increase.textContent = '+';
            controls.append(decrease, quantity, increase);
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.dataset.cartAction = 'remove';
            remove.dataset.name = name;
            remove.className = 'h-9 w-9 rounded-full text-sm text-gray-500 transition hover:bg-red-50 hover:text-red-600';
            remove.setAttribute('aria-label', `Remove ${name} from order`);
            remove.textContent = '×';
            actions.append(controls, remove);
            row.append(details, actions);
            cartItems.appendChild(row);
        });

        cartCount.textContent = itemCount;
        document.getElementById('open-cart').setAttribute('aria-label', `Open shopping cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`);
        const summary = getCartSummary();
        cartSubtotal.textContent = formatRupees(summary.subtotal);
        cartDiscount.textContent = `− ${formatRupees(summary.discount)}`;
        discountRow.classList.toggle('hidden', summary.discount === 0);
        discountMessage.textContent = summary.discount > 0
            ? 'Your 5% discount has been applied.'
            : `Add ${formatRupees(1500 - summary.subtotal)} more to unlock 5% off.`;
        cartTotal.textContent = formatRupees(summary.total);
        checkoutButton.disabled = itemCount === 0;
        clearCartButton.disabled = itemCount === 0;
        document.getElementById('add-another-item').disabled = false;
        updateFulfilment();
    }

    function openCart() {
        if (mobileMenuToggle.getAttribute('aria-expanded') === 'true') setMobileMenuOpen(false);
        lastFocusedElement = document.activeElement;
        cartOverlay.classList.remove('hidden');
        cartOverlay.setAttribute('aria-hidden', 'false');
        document.body.classList.add('overflow-hidden');
        document.getElementById('close-cart').focus();
    }

    function closeCart() {
        cartOverlay.classList.add('hidden');
        cartOverlay.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('overflow-hidden');
        if (lastFocusedElement) lastFocusedElement.focus();
    }

    document.querySelectorAll('[data-add-to-cart]').forEach((button) => {
        button.addEventListener('click', () => {
            const name = button.dataset.name;
            const price = Number(button.dataset.price);
            const existing = cart.get(name);
            cart.set(name, { price, quantity: existing ? existing.quantity + 1 : 1 });
            renderCart();
            showCartNotice(`${name} added to your cart`);
        });
    });

    cartItems.addEventListener('click', (event) => {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest('[data-cart-action]');
        if (!button) return;

        const item = cart.get(button.dataset.name);
        if (!item) return;
        if (button.dataset.cartAction === 'increase') item.quantity += 1;
        if (button.dataset.cartAction === 'decrease') item.quantity -= 1;
        if (button.dataset.cartAction === 'remove' || item.quantity <= 0) cart.delete(button.dataset.name);
        renderCart();
    });

    document.getElementById('open-cart').addEventListener('click', openCart);
    document.getElementById('close-cart').addEventListener('click', closeCart);
    cartOverlay.addEventListener('click', (event) => {
        if (event.target === cartOverlay) closeCart();
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !cartOverlay.classList.contains('hidden')) {
            closeCart();
        } else if (event.key === 'Escape' && mobileMenuToggle.getAttribute('aria-expanded') === 'true') {
            setMobileMenuOpen(false);
            mobileMenuToggle.focus();
        }

        if (event.key !== 'Tab' || cartOverlay.classList.contains('hidden')) return;
        const focusable = Array.from(cartDialog.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'))
            .filter((element) => element.getClientRects().length > 0);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });
    clearCartButton.addEventListener('click', () => {
        cart.clear();
        renderCart();
    });
    orderFulfilment.addEventListener('change', updateFulfilment);
    [orderName, deliveryAddress, orderNotes].forEach((field) => {
        field.addEventListener('input', () => {
            cartFormStatus.textContent = '';
        });
    });
    document.getElementById('add-another-item').addEventListener('click', () => {
        closeCart();
        const firstProduct = document.querySelector('[data-add-to-cart]');
        firstProduct.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
        firstProduct.focus({ preventScroll: true });
    });
    cartOrderForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (cart.size === 0) return;

        const name = orderName.value.trim();
        const address = deliveryAddress.value.trim();
        if (!name || (orderFulfilment.value === 'delivery' && !address)) {
            cartFormStatus.textContent = 'Enter your name and, for delivery, your address or area.';
            (!name ? orderName : deliveryAddress).focus();
            return;
        }

        const summary = getCartSummary();
        const orderLines = Array.from(cart, ([itemName, item]) => `- ${itemName} x${item.quantity} = ${formatRupees(item.price * item.quantity)}`);
        const fulfilment = orderFulfilment.value === 'delivery' ? 'Home delivery' : 'Pickup';
        const deliveryDetails = orderFulfilment.value === 'delivery'
            ? `\nAddress/area: ${address}\nDelivery: Free within 2 km; please confirm eligibility. Any fee outside this radius is not included in the estimate.`
            : '';
        const notes = orderNotes.value.trim() ? `\nNotes: ${orderNotes.value.trim()}` : '';
        const message = `Hi, my name is ${name}. I would like to place this order:\n${orderLines.join('\n')}\n\nSubtotal: ${formatRupees(summary.subtotal)}\n5% discount: ${formatRupees(summary.discount)}\nEstimated total: ${formatRupees(summary.total)}\nFulfilment: ${fulfilment}${deliveryDetails}${notes}`;
        cartFormStatus.textContent = 'Opening WhatsApp so you can review and send your order.';
        window.open(`https://wa.me/923350815963?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    });

    const eventForm = document.getElementById('event-booking-form');
    const eventName = document.getElementById('event-name');
    const eventType = document.getElementById('event-type');
    const eventGuests = document.getElementById('event-guests');
    const eventDate = document.getElementById('event-date');
    const eventFoodNeeds = document.getElementById('event-food-needs');
    const eventFormStatus = document.getElementById('event-form-status');
    const today = new Date();
    eventDate.min = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getDate()).padStart(2, '0')
    ].join('-');

    eventForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = eventName.value.trim();
        const guestCount = Number(eventGuests.value);
        const date = eventDate.value;
        if (!name || !eventType.value || !Number.isInteger(guestCount) || guestCount < 1 || !date || date < eventDate.min) {
            eventFormStatus.textContent = 'Please provide your name, event type, a valid guest count, and a future event date.';
            if (!name) eventName.focus();
            else if (!eventType.value) eventType.focus();
            else if (!Number.isInteger(guestCount) || guestCount < 1) eventGuests.focus();
            else eventDate.focus();
            return;
        }

        const eventTypeLabel = eventType.selectedOptions[0].textContent;
        const foodNeeds = eventFoodNeeds.value.trim() || 'Not specified';
        const message = `Hi, I would like to enquire about an event food order at Mini Cafe.\n\nName: ${name}\nEvent: ${eventTypeLabel}\nNumber of guests: ${guestCount}\nEvent date: ${date}\nFood requirements: ${foodNeeds}\n\nPlease confirm menu options, availability, pricing, and pickup or delivery arrangements. I understand this is an enquiry and not a confirmed booking.`;
        eventFormStatus.textContent = 'Opening WhatsApp so you can review and send your event enquiry.';
        window.open(`https://wa.me/923350815963?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    });
    [eventName, eventType, eventGuests, eventDate, eventFoodNeeds].forEach((field) => {
        field.addEventListener('input', () => {
            eventFormStatus.textContent = '';
        });
        field.addEventListener('change', () => {
            eventFormStatus.textContent = '';
        });
    });

    const contactForm = document.getElementById('contact-form');
    const contactName = document.getElementById('contact-name');
    const contactMessage = document.getElementById('msg');
    const formStatus = document.getElementById('form-status');
    contactForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = contactName.value.trim();
        const message = contactMessage.value.trim();
        if (!name || !message) {
            formStatus.textContent = 'Please enter your name and message before continuing.';
            (!name ? contactName : contactMessage).focus();
            return;
        }

        formStatus.textContent = 'Opening WhatsApp so you can review and send your message.';
        const text = `Hi, my name is ${name}. ${message}`;
        window.open(`https://wa.me/923350815963?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    });
    [contactName, contactMessage].forEach((field) => {
        field.addEventListener('input', () => {
            formStatus.textContent = '';
        });
    });

    renderCart();
})();
