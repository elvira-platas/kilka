(function ($) {
    "use strict";

    $.fn.kilkaAccessibleDropDown = function () {
        var el = $(this);

        $("a", el).focus(function () {
            $(this).parents("li").addClass("hover");
        }).blur(function () {
            $(this).parents("li").removeClass("hover");
        });
    };

    $(document).ready(function () {
        // Adapt audited legacy colors without removing their authored hue.
        // Keep original ink as the light/print fallback; CSS handles scheme changes.
        var legacyInkTokens = {
            "black": "ink",
            "rgb(0, 0, 0)": "ink",
            "rgb(28, 28, 28)": "ink",
            "rgb(51, 51, 51)": "ink",
            "darkslategray": "teal",
            "darkslategrey": "teal",
            "rgb(47, 79, 79)": "teal",
            "rgb(17, 85, 204)": "blue",
            "rgb(34, 111, 40)": "green",
            "red": "red",
            "rgb(255, 0, 0)": "red"
        };
        $("article.type-post .entry-content [style]").each(function () {
            var ink = this.style.getPropertyValue("color");
            var token = legacyInkTokens[ink];
            if (token) {
                this.style.setProperty(
                    "color",
                    "var(--kilka-legacy-" + token + ", " + ink + ")",
                    this.style.getPropertyPriority("color")
                );
            }
        });

        // Keep table semantics intact: scroll a wrapper, not a display:block table.
        var tableScrollers = [];
        $(".kilka-main-blog-context .entry-content table").each(function () {
            var table = this;
            var scroller = table.parentElement;
            if (!scroller.classList.contains("wp-block-table")) {
                scroller = document.createElement("div");
                scroller.className = "kilka-table-scroll";
                table.before(scroller);
                scroller.appendChild(table);
            }
            var originalTabindex = scroller.getAttribute("tabindex");
            var updateTableScroll = function () {
                if (scroller.scrollWidth > scroller.clientWidth + 1) {
                    if (originalTabindex === null) scroller.setAttribute("tabindex", "0");
                } else if (originalTabindex === null) {
                    scroller.removeAttribute("tabindex");
                }
            };
            tableScrollers.push(updateTableScroll);
            if (window.ResizeObserver) {
                var observer = new ResizeObserver(updateTableScroll);
                observer.observe(scroller);
                observer.observe(table);
            }
            updateTableScroll();
        });
        if (tableScrollers.length && !window.ResizeObserver) {
            $(window).on("resize.kilkaTables load.kilkaTables", function () {
                tableScrollers.forEach(function (update) { update(); });
            });

        }
        $(".kilka-main-blog-context .entry-content").addClass("kilka-tables-ready");

        var $primaryMenu = $("#primary-menu");
        var $responsiveMenu = $(".kilka-responsive-menu");
        var $backToTop = $(".back-to-top");
        var $exhibition = $(".kilka-exhibition");
        var menuLabel = $responsiveMenu.data("menu-label") || $primaryMenu.closest("nav").attr("aria-label");
        var getScrollTop = function () {
            return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
        };

        var menuMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        var menuViewport = window.visualViewport || window;
        var menuOpenY;
        var fitMenu = function () {
            var bottom = window.visualViewport ? menuViewport.offsetTop + menuViewport.height : window.innerHeight;
            // Leave the 10px gap below the button and 12px beneath the panel.
            var room = bottom - $menuButton[0].getBoundingClientRect().bottom - 22;
            menuPanel.style.setProperty("--kilka-menu-height", Math.max(60, Math.floor(room)) + "px");

            // Keep the search field in view when the keyboard reduces the available height.
            if (menuPanel.contains(document.activeElement)) {
                var panel = menuPanel.getBoundingClientRect();
                var field = document.activeElement.getBoundingClientRect();
                if (field.bottom > panel.bottom) menuPanel.scrollTop += field.bottom - panel.bottom + 6;
                else if (field.top < panel.top) menuPanel.scrollTop -= panel.top - field.top + 6;
            }
        };
        var closeMenuOnScroll = function () {
            if (Math.abs(getScrollTop() - menuOpenY) < 30) {
                fitMenu();
                return;
            }
            if (menuPanel.contains(document.activeElement)) {
                $menuButton[0].focus({ preventScroll: true });
            }
            $primaryMenu.slicknav("close");
        };
        $primaryMenu.kilkaAccessibleDropDown();
        $primaryMenu.slicknav({
            duration: menuMotion.matches ? 0 : 200,
            allowParentLinks: true,
            label: menuLabel,
            prependTo: ".kilka-responsive-menu",
            nestedParentLinks: false,
            closeOnClick: true,
            beforeOpen: function (trigger) {
                // SlickNav also calls these hooks for nested lists.
                trigger.attr("aria-expanded", "true");
                if (!trigger.hasClass("slicknav_btn")) return;
                menuOpenY = getScrollTop();
                fitMenu();
                // SlickNav makes the panel visible after this hook returns.
                window.requestAnimationFrame(function () { menuPanel.scrollTop = 0; });
                window.addEventListener("scroll", closeMenuOnScroll, { passive: true });
                menuViewport.addEventListener("resize", fitMenu);
            },
            beforeClose: function (trigger) {
                trigger.attr("aria-expanded", "false");
                if (!trigger.hasClass("slicknav_btn")) return;
                window.removeEventListener("scroll", closeMenuOnScroll);
                menuViewport.removeEventListener("resize", fitMenu);
            }
        });

        var $menuButton = $responsiveMenu.find(".slicknav_btn");
        var menuPanel = $responsiveMenu.find(".slicknav_nav").get(0);
        if ($menuButton.length) {
            menuPanel.id = "kilka-menu-panel";
            $menuButton.attr({
                "aria-label": menuLabel,
                "aria-controls": menuPanel.id,
                "aria-expanded": "false"
            });
            // SlickNav's arrow keys expect the links and submenu to be siblings.
            $(menuPanel).find(".slicknav_parent-link").each(function (index) {
                var $row = $(this);
                var id = menuPanel.id + "-" + (index + 1);
                $row.next("ul").attr("id", id);
                $row.children("a:not(.slicknav_item)").attr({ id: id + "-link", role: "menuitem" });
                $row.children(".slicknav_item").attr({
                    "aria-labelledby": id + "-link",
                    "aria-controls": id,
                    "aria-expanded": "false"
                }).on("keydown", function (event) {
                    if (event.key === " ") {
                        event.preventDefault();
                        this.click();
                    }
                });
                $row.contents().unwrap();
            });
            $primaryMenu.closest(".mainmenu-area").addClass("kilka-menu-enhanced");

            var menuRoot = $responsiveMenu[0];
            // Let Tab and Shift+Tab move on without leaving the panel over the new focus.
            document.addEventListener("focusin", function (event) {
                if ($menuButton.hasClass("slicknav_open") && !menuRoot.contains(event.target)) {
                    $primaryMenu.slicknav("close");
                    $(menuPanel).finish();
                }
            });

            var outsideTouchId = null;
            // A browser can shift a tap just outside the panel onto the nearest link.
            menuRoot.addEventListener("pointerdown", function (event) {
                outsideTouchId = null;
                if (event.pointerType === "touch" && $menuButton.hasClass("slicknav_open") &&
                    !menuRoot.contains(document.elementFromPoint(event.clientX, event.clientY))) {
                    outsideTouchId = event.pointerId;
                }
            }, true);

            // A tap outside dismisses immediately. Scrolling has its own threshold.
            document.addEventListener("click", function (event) {
                if (!$menuButton.hasClass("slicknav_open")) return;
                if (menuRoot.contains(event.target)) {
                    if (outsideTouchId === null || event.pointerId !== outsideTouchId) return;
                    event.preventDefault();
                    event.stopPropagation();
                }
                $primaryMenu.slicknav("close");
            }, true);
        }
        var updateMenuMotion = function () {
            var menu = $primaryMenu.data("plugin_slicknav");
            if (menu) menu.settings.duration = menuMotion.matches ? 0 : 200;
            if (menuMotion.matches) $responsiveMenu.find("ul").finish();
        };
        if (menuMotion.addEventListener) menuMotion.addEventListener("change", updateMenuMotion);
        else if (menuMotion.addListener) menuMotion.addListener(updateMenuMotion);
        // Handle Escape before SlickNav's own link handler to avoid toggling twice.
        document.addEventListener("keydown", function (event) {
            if (event.key !== "Escape" || !$menuButton.hasClass("slicknav_open") ||
                !$responsiveMenu.get(0) || !$responsiveMenu.get(0).contains(event.target)) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            $primaryMenu.slicknav("close");
            $menuButton.trigger("focus");
        }, true);

        var menuUtilitiesTemplate = $responsiveMenu.find(".kilka-menu-utilities-template").get(0);
        var colorSchemeTemplate = $responsiveMenu.find(".kilka-color-scheme-template").get(0);
        var colorSchemeStorageKey = "kilka-color-scheme";
        var colorSchemeMedia = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
        var isExhibitionContext = document.documentElement.getAttribute("data-color-scheme-context") === "exhibition";

        if (menuUtilitiesTemplate && menuUtilitiesTemplate.content) {
            $responsiveMenu.find(".slicknav_nav").first().append(menuUtilitiesTemplate.content.cloneNode(true));
            menuUtilitiesTemplate.remove();
        }

        if (colorSchemeTemplate && colorSchemeTemplate.content) {
            $responsiveMenu.find(".slicknav_nav").first().append(colorSchemeTemplate.content.cloneNode(true));
            colorSchemeTemplate.remove();
        }

        var $colorSchemeButtons = $responsiveMenu.find("[data-color-scheme-option]");

        var getColorSchemePreference = function () {
            var preference = document.documentElement.getAttribute("data-color-scheme-preference");

            return preference === "light" || preference === "dark" ? preference : "auto";
        };

        var resolveColorScheme = function (preference) {
            if (isExhibitionContext) {
                return "light";
            }

            if (preference !== "auto") {
                return preference;
            }

            return colorSchemeMedia && colorSchemeMedia.matches ? "dark" : "light";
        };

        var applyColorScheme = function (preference, persist) {
            if (preference !== "light" && preference !== "dark") {
                preference = "auto";
            }

            var resolvedScheme = resolveColorScheme(preference);

            document.documentElement.setAttribute("data-color-scheme-preference", preference);
            document.documentElement.setAttribute("data-color-scheme", resolvedScheme);
            document.documentElement.style.colorScheme = resolvedScheme;
            $colorSchemeButtons.attr("aria-pressed", "false");
            $colorSchemeButtons.filter('[data-color-scheme-option="' + preference + '"]').attr("aria-pressed", "true");

            if (persist) {
                try {
                    if (preference === "auto") {
                        window.localStorage.removeItem(colorSchemeStorageKey);
                    } else {
                        window.localStorage.setItem(colorSchemeStorageKey, preference);
                    }
                } catch (error) {
                    // The selected scheme still applies for this page when storage is unavailable.
                }
            }
        };

        if ($colorSchemeButtons.length) {
            applyColorScheme(getColorSchemePreference(), false);

            $colorSchemeButtons.on("click", function () {
                applyColorScheme($(this).data("color-scheme-option"), true);
            });
        }

        if (colorSchemeMedia) {
            var handleSystemColorSchemeChange = function () {
                if (getColorSchemePreference() === "auto") {
                    applyColorScheme("auto", false);
                }
            };

            if (colorSchemeMedia.addEventListener) {
                colorSchemeMedia.addEventListener("change", handleSystemColorSchemeChange);
            } else if (colorSchemeMedia.addListener) {
                colorSchemeMedia.addListener(handleSystemColorSchemeChange);
            }
        }

        $(window).on("storage.kilkaColorScheme", function (event) {
            var originalEvent = event.originalEvent;

            if (originalEvent && originalEvent.key === colorSchemeStorageKey) {
                applyColorScheme(originalEvent.newValue || "auto", false);
            }
        });

        if ($backToTop.length) {
            var getBackToTopThreshold = function () {
                return window.matchMedia && window.matchMedia("(max-width: 767px)").matches ? 200 : 400;
            };

            var page = document.getElementById("page");
            var footer = page && page.querySelector(".footer-area");
            var topButton = $backToTop[0];
            var topAnchor = topButton.closest(".kilka-top-anchor");
            var lowerLinks = document.querySelectorAll(".nav-links a, .page-links a, .ka-end a, .ka-after a");
            var pending = false;
            // Use the same phone test as the reader, including landscape.
            var phone = window.matchMedia && window.matchMedia("(pointer: coarse)").matches &&
                Math.min(window.screen.width, window.screen.height) < 600;
            var idleTimer;
            var lastScrollTop;
            var canFade = false;
            var topPressed = false;

            var updateTopIdle = function (scrollTop, visible) {
                var fade = visible && !topPressed && (!footer || footer.getBoundingClientRect().top >= window.innerHeight);
                // Layout updates alone should not bring the arrow back while reading.
                if (scrollTop === lastScrollTop && fade === canFade) {
                    return;
                }
                lastScrollTop = scrollTop;
                canFade = fade;
                window.clearTimeout(idleTimer);
                $backToTop.removeClass("is-idle");
                if (canFade) {
                    idleTimer = window.setTimeout(function () {
                        $backToTop.addClass("is-idle");
                    }, 2000);
                }
            };

            var updateBackToTop = function () {
                pending = false;
                var scrollTop = getScrollTop();
                var visible = scrollTop > getBackToTopThreshold();
                var lift = 0;
                if (phone) {
                    updateTopIdle(scrollTop, visible);
                }
                // CSS keeps the button above the footer. Only nearby links need extra clearance.
                if (topAnchor && lowerLinks.length && (visible || topButton === document.activeElement)) {
                    var button = topButton.getBoundingClientRect();
                    var base = topAnchor.getBoundingClientRect().top - parseFloat(getComputedStyle(topButton).right);
                    for (var i = lowerLinks.length - 1; i >= 0; i--) {
                        var box = lowerLinks[i].getBoundingClientRect();
                        var bottom = base - lift;
                        if (box.right > button.left && box.left < button.right &&
                            box.top < bottom && box.bottom > bottom - button.height) {
                            lift = base - box.top + 8;
                        }
                    }
                }
                if (lowerLinks.length) {
                    topButton.style.setProperty("--kilka-top-lift", Math.ceil(lift) + "px");
                }
                $backToTop.toggleClass("is-visible", visible);
            };

            var scheduleBackToTop = function () {
                if (!pending) {
                    pending = true;
                    window.requestAnimationFrame(updateBackToTop);
                }
            };

            updateBackToTop();
            $(window).on("scroll.kilkaBackToTop resize.kilkaBackToTop pageshow.kilkaBackToTop load.kilkaBackToTop", scheduleBackToTop);
            if (phone) {
                // A touch may start just before the timer fires, before :active applies.
                $backToTop.on("pointerdown", function () {
                    topPressed = true;
                    updateTopIdle(getScrollTop(), false);
                });
                $(window).on("pointerup.kilkaBackToTop pointercancel.kilkaBackToTop blur.kilkaBackToTop", function () {
                    if (topPressed) {
                        topPressed = false;
                        scheduleBackToTop();
                    }
                });
            }
            if (page && (lowerLinks.length || phone) && window.ResizeObserver) {
                var observer = new ResizeObserver(scheduleBackToTop);
                observer.observe(page);
                if (footer) observer.observe(footer);
            }

            $backToTop.on("click", function () {
                var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

                // Resume keyboard navigation at the top and let the button hide after a tap.
                if (page && document.activeElement === topButton) {
                    if (!page.hasAttribute("tabindex")) page.setAttribute("tabindex", "-1");
                    page.focus({ preventScroll: true });
                }

                if (!reduceMotion && "scrollBehavior" in document.documentElement.style) {
                    window.scrollTo({
                        top: 0,
                        behavior: "smooth"
                    });
                } else {
                    window.scrollTo(0, 0);
                }
            });
        }

        if ($exhibition.length) {
            var $information = $exhibition.find(".kilka-exhibition__information");
            var $informationToggle = $exhibition.find(".kilka-exhibition__information-toggle");
            var $informationClose = $exhibition.find(".kilka-exhibition__information-close");
            var lastFocusedElement = null;

            var closeInformation = function () {
                $information.attr("hidden", "hidden");
                $informationToggle.attr("aria-expanded", "false");
                $("body").removeClass("kilka-exhibition-information-open");
                $(document).off("keydown.kilkaExhibitionInformation");

                if (lastFocusedElement) {
                    lastFocusedElement.focus();
                }
            };

            var openInformation = function (event) {
                event.preventDefault();
                lastFocusedElement = document.activeElement;
                $information.removeAttr("hidden");
                $informationToggle.attr("aria-expanded", "true");
                $("body").addClass("kilka-exhibition-information-open");
                $informationClose.focus();

                $(document).on("keydown.kilkaExhibitionInformation", function (event) {
                    var $focusableElements;

                    if (event.key === "Escape") {
                        event.preventDefault();
                        closeInformation();
                    } else if (event.key === "Tab") {
                        $focusableElements = $information.find("a[href], button:not([disabled])").filter(":visible");

                        if (event.shiftKey && document.activeElement === $focusableElements.first()[0]) {
                            event.preventDefault();
                            $focusableElements.last().focus();
                        } else if (!event.shiftKey && document.activeElement === $focusableElements.last()[0]) {
                            event.preventDefault();
                            $focusableElements.first().focus();
                        }
                    }
                });
            };

            $informationToggle.on("click", openInformation);
            $informationClose.on("click", closeInformation);
            $information.on("click", function (event) {
                if (event.target === this) {
                    closeInformation();
                }
            });
            // Keep information readable if this enhancement never runs.
            if ($information.length) {
                $information.attr({ "hidden": "hidden", "role": "dialog", "aria-modal": "true" })
                    .addClass("is-enhanced");
                $informationClose.removeAttr("hidden");
                $informationToggle.attr({ "aria-expanded": "false", "role": "button" });
                $informationToggle.on("keydown", function (event) {
                    if (event.key === " ") openInformation(event);
                });
            }
        }
    });
}(jQuery));
