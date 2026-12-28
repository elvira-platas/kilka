<?php
/**
 * The template for displaying 404 pages (not found)
 *
 * @link https://codex.wordpress.org/Creating_an_Error_404_Page
 *
 * @package Kilka
 */

get_header();
?>
<main id="content" tabindex="-1">
	<section class="breadcrumbs-area">
		<div class="container">
			<div class="row">
				<div class="col-lg-12">
					<h2><?php esc_html_e( 'Error 404', 'kilka' ); ?></h2>
				</div>
			</div>
		</div>
	</section>

	<section id="blog" class="section page error-page">
		<div class="container">
			<div class="row">
				<div class="col-lg-12 text-center">
					<h2><?php esc_html_e( 'Page not found', 'kilka' ); ?></h2>
					<a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="button"><?php esc_html_e( 'Back to home', 'kilka' ); ?></a>
				</div>
			</div>
		</div>
	</section>
</main>
<?php
get_footer();
