/* scottensel.com - no libraries needed */
(function () {
    'use strict';

    var root = document.documentElement;
    var $ = function (sel) { return document.querySelector(sel); };
    var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

    /* Photos further down the page: start loading them before they scroll into view */
    var photos = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.remove('photo-lazy');
            photos.unobserve(entry.target);
        });
    }, { rootMargin: '150% 0px' });
    $$('.photo-lazy').forEach(function (el) { photos.observe(el); });

    /* Sticky navigation: on once the hero has scrolled to within 60px of the top */
    var nav = $('nav');
    new IntersectionObserver(function (entries) {
        nav.classList.toggle('sticky', !entries[entries.length - 1].isIntersecting);
    }, { rootMargin: '-60px 0px 0px 0px' }).observe($('.hero-image'));

    /* Fade a group in when one of its elements reaches the middle of the screen */
    ['.js--wp-1', '.js--wp-3'].forEach(function (group) {
        var items = $$(group);
        var fade = new IntersectionObserver(function (entries) {
            if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
            items.forEach(function (el) { el.classList.add('animated'); });
            fade.disconnect();
        }, { rootMargin: '1000000px 0px -50% 0px' });
        items.forEach(function (el) { fade.observe(el); });
    });

    /* Mobile menu */
    var menu = $('.js--main-nav');
    var icon = $('.js--nav-icon i');
    var slide;
    $('.js--nav-icon').addEventListener('click', function () {
        var opening = icon.classList.contains('ion-navicon-round');
        icon.classList.toggle('ion-navicon-round', !opening);
        icon.classList.toggle('ion-close-round', opening);
        if (slide) slide.cancel();
        menu.classList.add('open');
        var style = getComputedStyle(menu);
        var shut = { height: 0, marginTop: 0, marginBottom: 0, overflow: 'hidden' };
        var full = { height: style.height, marginTop: style.marginTop, marginBottom: style.marginBottom, overflow: 'hidden' };
        slide = menu.animate(opening ? [shut, full] : [full, shut], { duration: 200, easing: 'ease-in-out' });
        if (!opening) slide.onfinish = function () { menu.classList.remove('open'); };
    });

    /* Menu links glide to their section without changing the address */
    $$('a[href^="#"]').forEach(function (link) {
        link.addEventListener('click', function (event) {
            var target = document.getElementById(link.getAttribute('href').slice(1));
            if (!target) return;
            event.preventDefault();
            target.scrollIntoView({ behavior: 'smooth' });
        });
    });

    /* Back-to-top button, shown after 2000px */
    var topButton = $('#myBtn');
    var topShown = false;
    function updateTopButton() {
        var show = window.pageYOffset > 2000;
        if (show === topShown) return;
        topShown = show;
        topButton.style.display = show ? 'block' : 'none';
    }
    window.addEventListener('scroll', updateTopButton, { passive: true });
    updateTopButton();
    topButton.addEventListener('click', function () { window.scrollTo(0, 0); });

    /* Dark mode. The saved choice is applied by the short script at the top of index.html */
    var toggle = $('.switch input');
    var logo = $('#img-switch');
    var lightLogo = logo.getAttribute('src');
    function showTheme(theme) {
        root.setAttribute('data-theme', theme);
        logo.src = theme === 'dark' ? logo.getAttribute('data-dark') : lightLogo;
    }
    if (root.getAttribute('data-theme') === 'dark') {
        toggle.checked = true;
        showTheme('dark');
    }
    toggle.addEventListener('change', function () {
        var theme = toggle.checked ? 'dark' : 'light';
        showTheme(theme);
        try { localStorage.setItem('theme', theme); } catch (e) { /* storage turned off */ }
    });
}());
