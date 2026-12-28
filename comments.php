<?php
/**
 * The template for displaying comments
 *
 * This is the template that displays the area of the page that contains both the current comments
 * and the comment form.
 *
 * @link https://developer.wordpress.org/themes/basics/template-hierarchy/
 *
 * @package Kilka
 */

/*
 * If the current post is protected by a password and
 * the visitor has not yet entered the password we will
 * return early without loading the comments.
 */
if ( post_password_required() ) {
	return;
}
?>

<div id="comments" class="comments-area">

	<?php
	// You can start editing here -- including this comment!
	if ( have_comments() ) :
		?>
		<h2 class="comments-title">
			<?php
			$kilka_comment_count = (int) get_comments_number();
			printf(
				/* translators: 1: number of comments, 2: post title. */
				esc_html( _nx( '%1$s comment on “%2$s”', '%1$s comments on “%2$s”', $kilka_comment_count, 'comments title', 'kilka' ) ),
				number_format_i18n( $kilka_comment_count ),
				'<span>' . wp_kses_post( get_the_title() ) . '</span>'
			);
			?>
		</h2><!-- .comments-title -->

		<?php
		the_comments_navigation();
		$kilka_show_avatars = get_theme_mod( 'kilka_show_comment_avatars', false ) && get_option( 'show_avatars' );
		?>

		<ol class="comment-list<?php echo $kilka_show_avatars ? ' kilka-comment-avatars' : ''; ?>">
			<?php
			wp_list_comments(
				array(
					'style'       => 'ol',
					'short_ping'  => true,
					'avatar_size' => $kilka_show_avatars ? 32 : 0,
				)
			);
			?>
		</ol><!-- .comment-list -->

		<?php
		the_comments_navigation();

		// If comments are closed and there are comments, let's leave a little note, shall we?
		if ( ! comments_open() ) :
			?>
			<p class="no-comments"><?php esc_html_e( 'Comments are closed.', 'kilka' ); ?></p>
			<?php
		endif;

	endif; // Check for have_comments().

	comment_form();
	?>

</div><!-- #comments -->
