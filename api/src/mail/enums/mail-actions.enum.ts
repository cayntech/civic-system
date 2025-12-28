export enum MailAction {
  WELCOME_MESSAGE = 'welcome_message', // Done
  RESET_PASSWORD = 'reset_password', // Done
  COURSE_ENROLLMENT = 'course_enrollment', // Done
  TEMPLATE_PURCHASE = 'template_purchase', // Done
  PASSWORD_CHANGED_SUCCESS = 'password_changed_success',
  ACCOUNT_VERIFICATION = 'account_verification',
  PAYMENT_SUCCESS = 'payment_success',
  PAYMENT_FAILED = 'payment_failed',

  // Course-related emails
  COURSE_COMPLETION = 'course_completion',
  CERTIFICATE_ISSUED = 'certificate_issued',
  COURSE_REMINDER = 'course_reminder',
  COURSE_UPDATE = 'course_update',
  NEW_LESSON_AVAILABLE = 'new_lesson_available',

  // Subscription and billing
  SUBSCRIPTION_RENEWAL_REMINDER = 'subscription_renewal_reminder',
  SUBSCRIPTION_EXPIRED = 'subscription_expired',
  SUBSCRIPTION_CANCELLED = 'subscription_cancelled',
  INVOICE_DUE_REMINDER = 'invoice_due_reminder',
  INVOICE_OVERDUE = 'invoice_overdue',
  INVOICE_SENT = 'invoice_sent',
  REFUND_PROCESSED = 'refund_processed',

  // User engagement
  INACTIVITY_REMINDER = 'inactivity_reminder',
  COURSE_RECOMMENDATION = 'course_recommendation',
  ACHIEVEMENT_UNLOCKED = 'achievement_unlocked',
  MILESTONE_REACHED = 'milestone_reached',

  // Admin and support
  SUPPORT_TICKET_CREATED = 'support_ticket_created',
  SUPPORT_TICKET_UPDATED = 'support_ticket_updated',
  ADMIN_ALERT = 'admin_alert',
  SYSTEM_MAINTENANCE = 'system_maintenance',

  // Marketing and promotions
  NEW_COURSE_ANNOUNCEMENT = 'new_course_announcement',
  SPECIAL_OFFER = 'special_offer',
  DISCOUNT_CODE = 'discount_code',
  SEASONAL_CAMPAIGN = 'seasonal_campaign',

  // Account management
  ACCOUNT_SUSPENDED = 'account_suspended',
  ACCOUNT_REACTIVATED = 'account_reactivated',
  PROFILE_UPDATE = 'profile_update',
  EMAIL_CHANGE_CONFIRMATION = 'email_change_confirmation',

  // Social and community
  COURSE_REVIEW_REQUEST = 'course_review_request',
  INSTRUCTOR_MESSAGE = 'instructor_message',
  STUDENT_MESSAGE = 'student_message',
  FORUM_NOTIFICATION = 'forum_notification',

  // Technical and security
  LOGIN_ALERT = 'login_alert',
  SECURITY_ALERT = 'security_alert',
  DEVICE_VERIFICATION = 'device_verification',
  BACKUP_REMINDER = 'backup_reminder',

  // Course content
  ASSIGNMENT_DUE = 'assignment_due',
  ASSIGNMENT_GRADED = 'assignment_graded',
  QUIZ_REMINDER = 'quiz_reminder',
  LIVE_SESSION_REMINDER = 'live_session_reminder',

  // Payment processing
  PAYMENT_PENDING = 'payment_pending',
  PAYMENT_DECLINED = 'payment_declined',
  PAYMENT_REFUNDED = 'payment_refunded',
  PAYMENT_PARTIAL_REFUND = 'payment_partial_refund',

  // Course management
  COURSE_PUBLISHED = 'course_published',
  COURSE_UNPUBLISHED = 'course_unpublished',
  ENROLLMENT_CANCELLED = 'enrollment_cancelled',
  ENROLLMENT_EXPIRED = 'enrollment_expired',

  // Instructor notifications
  NEW_STUDENT_ENROLLED = 'new_student_enrolled',
  COURSE_REVIEW_RECEIVED = 'course_review_received',
  REVENUE_REPORT = 'revenue_report',
  INSTRUCTOR_PAYOUT = 'instructor_payout',

  // System notifications
  MAINTENANCE_SCHEDULED = 'maintenance_scheduled',
  FEATURE_UPDATE = 'feature_update',
  BUG_FIX_ANNOUNCEMENT = 'bug_fix_announcement',
  SERVICE_DEGRADATION = 'service_degradation',

  // Compliance and legal
  PRIVACY_POLICY_UPDATE = 'privacy_policy_update',
  TERMS_OF_SERVICE_UPDATE = 'terms_of_service_update',
  GDPR_REQUEST = 'gdpr_request',
  DATA_BREACH_NOTIFICATION = 'data_breach_notification',

  // Analytics and reporting
  WEEKLY_PROGRESS_REPORT = 'weekly_progress_report',
  MONTHLY_LEARNING_SUMMARY = 'monthly_learning_summary',
  ACHIEVEMENT_REPORT = 'achievement_report',
  LEARNING_ANALYTICS = 'learning_analytics',
}

export enum MailEncryption {
  SSL = 'ssl',
  TLS = 'tls',
}
