<?php
/**
 * Template part for displaying a message that posts cannot be found
 *
 * @link https://developer.wordpress.org/themes/basics/template-hierarchy/
 *
 * @package Kilka
 */

// WordPress can also flag a Second Blog search as a post type archive.
$kilka_empty_blog = ! is_search() && ( is_home() || (
	is_post_type_archive( 'world_note' ) && ! is_tax() && ! is_date() && ! is_author() && ! is_category() && ! is_tag()
) );
?>

<section class="no-results not-found">
	<?php if ( $kilka_empty_blog ) : ?>
		<header class="page-header">
			<h1 class="page-title"><?php esc_html_e( 'There are no posts here yet.', 'kilka' ); ?></h1>
		</header>
		<?php
		if ( is_home() && current_user_can( 'publish_posts' ) ) :
			printf(
				'<p>' . wp_kses(
					/* translators: 1: link to WP admin new post page. */
					__( 'Ready to publish your first post? <a href="%1$s">Get started here</a>.', 'kilka' ),
					array(
						'a' => array(
							'href' => array(),
						),
					)
				) . '</p>',
				esc_url( admin_url( 'post-new.php' ) )
			);
		endif;
		?>
	<?php else : ?>
		<?php if ( ! is_search() ) : ?>
			<header class="page-header">
				<h1 class="page-title"><?php esc_html_e( 'Nothing found', 'kilka' ); ?></h1>
			</header>
		<?php endif; ?>
		<div class="page-content">
			<?php if ( is_search() ) : ?>
				<p><?php esc_html_e( 'No results found. Try different search terms.', 'kilka' ); ?></p>
			<?php endif; ?>
			<?php get_search_form(); ?>
		</div>
	<?php endif; ?>
</section><!-- .no-results -->
