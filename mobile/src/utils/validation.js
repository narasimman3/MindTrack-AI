const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email.trim()) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Please enter your password.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
}

export function validateRegister({ fullName, email, password, confirmPassword }) {
  const errors = {};
  if (!fullName.trim()) {
    errors.fullName = 'Please enter your full name.';
  } else if (fullName.trim().length < 2) {
    errors.fullName = 'Name must be at least 2 characters.';
  }

  if (!email.trim()) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Please create a password.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function validateJournal({ title, content, mood }) {
  const errors = {};
  if (!title.trim()) {
    errors.title = 'Give your entry a short title.';
  }
  if (!content.trim()) {
    errors.content = 'Write a few thoughts before saving.';
  } else if (content.trim().length < 10) {
    errors.content = 'Please write at least 10 characters.';
  }
  if (!mood) {
    errors.mood = 'Choose how you are feeling.';
  }
  return errors;
}

export function validateProfile({ name, email }) {
  const errors = {};
  if (!name.trim()) {
    errors.name = 'Name cannot be empty.';
  }
  if (!email.trim()) {
    errors.email = 'Email cannot be empty.';
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}
