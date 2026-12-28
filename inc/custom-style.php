<?php
function kilka_custom_css() {
    // Keep Customizer CSS in the style dependency chain without an empty request.
    wp_register_style( 'kilka-custom', false, array( 'kilka-style' ), null );
    wp_enqueue_style( 'kilka-custom' );

    $site_title_font = get_theme_mod( 'kilka_site_title_font', 'system-ui' );
    if ( function_exists( 'kilka_sanitize_site_title_font' ) ) {
        $site_title_font = kilka_sanitize_site_title_font( $site_title_font );
    }

    $announcement_font = kilka_sanitize_announcement_font( get_theme_mod( 'kilka_announcement_font', 'system-ui' ) );
    $announcement_family = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    $announcement_weight = '500';
    if ( 'kelly-slab' === $announcement_font ) {
        $announcement_family = '"Kilka Announcement Kelly Slab", serif';
        $announcement_weight = '400';
        if ( kilka_get_active_announcement() ) {
            wp_enqueue_style( 'kilka-announcement-font', get_template_directory_uri() . '/assets/css/announcement-font.css', array(), filemtime( get_template_directory() . '/assets/css/announcement-font.css' ) );
        }
    }

    $site_title_size = min( 100, max( 14, absint( get_theme_mod( 'kilka_site_title_size', 14 ) ) ) );

    $reading_light = sanitize_hex_color( get_theme_mod( 'kilka_continue_reading_color' ) ) ?: '#000000';
    $reading_dark  = sanitize_hex_color( get_theme_mod( 'kilka_continue_reading_color_dark' ) ) ?: '#b8bac1';

    $continue_reading_weight = get_theme_mod( 'kilka_continue_reading_weight', '400' );
    if ( function_exists( 'kilka_sanitize_continue_reading_weight' ) ) {
        $continue_reading_weight = kilka_sanitize_continue_reading_weight( $continue_reading_weight );
    }

    $kilka_custom_css = '.kilka-site-announcement { font-family: ' . $announcement_family . '; font-weight: ' . $announcement_weight . '; font-synthesis: none; }';
    
    $kilka_custom_css .= '
        :root {
            --kilka-reading-light: '.esc_attr( $reading_light ).';
            --kilka-reading-dark: '.esc_attr( $reading_dark ).';
        }
    ';

    // Shafarik needs more room between lines than the system font.
    $font_family = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    $font_weight = '700';
    $title_line_height = '1.2em';

    if ( 'Shafarik' === $site_title_font ) {
        $font_family = '"Shafarik", serif';
        $font_weight = '400';
        $title_line_height = '1.6em';
        wp_enqueue_style( 'kilka-site-title-font', get_template_directory_uri() . '/assets/css/site-title-font.css', array(), filemtime( get_template_directory() . '/assets/css/site-title-font.css' ) );
    }

    $kilka_custom_css .= '
        .site-title a {
            font-family: '.$font_family.' !important;
            font-size: '.esc_attr( $site_title_size ).'px !important;
            font-size: min(var(--kilka-site-title-size), 1rem + 6vw) !important;
            font-weight: '.$font_weight.' !important;
            font-synthesis: none;
            line-height: max(26px, '.$title_line_height.');
            max-width: 100%;
            overflow-wrap: anywhere;
        }
    ';

    $kilka_custom_css .= '
        .entry-content a.button {
            color: var(--kilka-continue-reading-color);
            font-weight: '.esc_attr( $continue_reading_weight ).' !important;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            text-decoration: none;
            transition: none;
            min-height: 48px;
            min-width: 48px;
            padding: 8px 0;
            background: transparent;
            border: none;
        }

        .entry-content a.button.format-arrow {
            padding: 0;
            width: 48px;
        }

        /* Shared reading arrow style */
        .kilka-button-arrow {
            align-items: center;
            background: none;
            display: inline-flex;
            height: 22px;
            justify-content: center;
            transition: transform 0.2s ease;
            width: 22px;
        }

        .kilka-button-arrow svg {
            display: block;
            fill: none;
            height: 22px;
            stroke: currentColor;
            width: 22px;
        }

        .entry-content a.button:hover .kilka-button-arrow {
            transform: translateX(3px);
        }
    ';

    $kilka_custom_css .= '
        /* Navigation visibility is managed after progressive enhancement. */
        
        /* Compact site masthead: home link on the left, menu on the right. */
        .header-main-flex {
            display: block;
            position: relative;
            width: 100%;
            --kilka-header-row-height: 48px;
            --kilka-menu-size: 42px;
            --kilka-site-title-size: '.esc_attr( $site_title_size ).'px;
            overflow: visible;
        }

        .site-branding {
            width: 100%;
        }

        .site-branding-main {
            align-items: center;
            box-sizing: border-box;
            display: flex;
            gap: 20px;
            justify-content: space-between;
            min-height: var(--kilka-header-row-height);
            width: 100%;
        }

        .site-branding-main::before {
            display: none;
        }

        .site-branding-identity {
            min-width: 0;
            text-align: left;
        }

        .site-title a {
            align-items: center;
            display: inline-flex;
            min-height: var(--kilka-header-row-height);
        }

        .kilka-responsive-menu { 
            display: block !important;
            flex: 0 0 var(--kilka-menu-size);
            position: relative;
            left: auto;
            right: auto;
            top: auto;
            transform: none;
            z-index: 11000;
            margin: 0 !important;
        }

        /* Reduce header paddings */
        header#masthead {
            padding-bottom: 10px !important;
            margin-bottom: 0 !important;
        }

        /* Reduce distance to content */
        #content {
            margin-top: 0 !important;
            padding-top: 5px !important;
        }

        /* Slicknav button styling */
        .slicknav_menu {
            display: block !important;
            background: transparent !important;
            margin: 0 !important;
            padding: 0 !important;
            position: relative;
            width: var(--kilka-menu-size);
            z-index: 11000;
        }

        .slicknav_btn {
            align-items: center;
            background-color: var(--kilka-control-background, #fff) !important;
            border: 1px solid var(--kilka-border, #d7d7d7) !important;
            border-radius: 50%;
            box-sizing: border-box;
            cursor: pointer;
            display: flex !important;
            float: none !important;
            height: var(--kilka-menu-size);
            justify-content: center;
            left: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            text-shadow: none !important;
            transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
            width: var(--kilka-menu-size);
        }

        .slicknav_btn:hover,
        .slicknav_btn:focus-visible {
            background-color: var(--kilka-control-hover, #f2f2f2) !important;
            border-color: var(--kilka-border-hover, #aaa) !important;
            box-shadow: var(--kilka-control-shadow-hover, 0 3px 12px rgba(0, 0, 0, 0.1));
        }

        .slicknav_btn:focus-visible {
            outline: 2px solid var(--kilka-focus, #444);
            outline-offset: 3px;
        }

        /* Remove MENU text */
        .slicknav_btn::before {
            display: none !important;
        }

        .slicknav_menu .slicknav_icon {
            display: flex !important;
            flex-direction: column;
            gap: 4px;
            height: 18px !important;
            justify-content: center;
            margin: 0 !important;
            width: 18px !important;
        }

        .slicknav_menu .slicknav_icon-bar {
            background-color: var(--kilka-control-ink, #666) !important;
            border-radius: 2px;
            display: block !important;
            height: 2px !important;
            margin: 0 !important;
            transform-origin: center;
            transition: opacity 0.2s ease, transform 0.2s ease;
            width: 18px !important;
        }

        .slicknav_btn.slicknav_open span.slicknav_icon-bar:first-child {
            transform: translateY(6px) rotate(45deg) !important;
            transform-origin: center !important;
        }

        .slicknav_btn.slicknav_open span.slicknav_icon-bar:nth-child(2) {
            display: block !important;
            opacity: 0;
        }

        .slicknav_btn.slicknav_open span.slicknav_icon-bar:last-child {
            transform: translateY(-6px) rotate(-45deg) !important;
            transform-origin: center !important;
        }

        /* Dropdown menu */
        .slicknav_nav {
            background: var(--kilka-panel-background, #fff) !important;
            border: 1px solid var(--kilka-panel-border, #e4e4e4);
            border-radius: 10px;
            box-shadow: var(--kilka-panel-shadow, 0 12px 30px rgba(0, 0, 0, 0.12));
            display: none;
            left: auto !important;
            max-width: calc(100vw - 30px);
            min-width: 0;
            padding: 6px !important;
            position: absolute;
            right: 0 !important;
            text-align: left !important;
            top: calc(100% + 10px);
            transform: none !important;
            width: 280px;
            z-index: 11010;
        }
        
        .slicknav_open .slicknav_nav {
            display: block !important;
        }
        
        .slicknav_nav li {
            margin: 0 !important;
            padding: 0 !important;
        }

        /* Let SlickNav hide and show each list. Keep the parent link and arrow separate. */
        .slicknav_nav .slicknav_parent {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 44px;
            overflow-wrap: anywhere;
        }

        .slicknav_nav ul {
            grid-column: 1 / -1;
            margin: 0;
            padding-inline-start: 14px;
        }

        .slicknav_nav .slicknav_item {
            display: flex !important;
            align-items: center;
            justify-content: center;
        }

        .slicknav_nav .slicknav_arrow {
            margin: 0;
        }

        .slicknav_nav li + li {
            border-top: 1px solid var(--kilka-border-soft, #eee);
        }

        .slicknav_nav a {
            border: 0;
            border-radius: 6px;
            color: var(--kilka-panel-ink, #333) !important;
            display: block !important;
            font-size: 14px;
            font-weight: 600;
            letter-spacing: normal;
            line-height: 1.4;
            padding: 12px 14px !important;
            text-transform: none;
        }

        .slicknav_nav a:hover,
        .slicknav_nav a:focus {
            background-color: var(--kilka-control-hover, #f2f2f2) !important;
            color: var(--kilka-control-ink-hover, #444) !important;
            text-decoration: none;
        }

        /* Keep the menu label available to screen readers. */
        .slicknav_menu .slicknav_menutxt {
            border: 0 !important;
            clip: rect(1px, 1px, 1px, 1px) !important;
            clip-path: inset(50%) !important;
            height: 1px !important;
            margin: -1px !important;
            overflow: hidden !important;
            padding: 0 !important;
            position: absolute !important;
            width: 1px !important;
        }

        /* Mobile responsiveness */
        @media (max-width: 767px) {
            .site-branding-main {
                gap: 12px;
            }

            .site-branding-identity {
                flex: 1 1 auto;
            }

            .kilka-responsive-menu {
                width: var(--kilka-menu-size);
            }
        }
    ';

    wp_add_inline_style( 'kilka-custom', $kilka_custom_css );
}
add_action( 'wp_enqueue_scripts', 'kilka_custom_css' );
