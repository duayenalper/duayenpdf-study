#[repr(u32)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum AnswerResult {
    Unkeyed = 0,
    Correct = 1,
    Incorrect = 2,
}

pub fn answer_result(answer: &[u16], key: &[u16]) -> AnswerResult {
    if key.is_empty() {
        AnswerResult::Unkeyed
    } else if answer == key {
        AnswerResult::Correct
    } else {
        AnswerResult::Incorrect
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn study_grading_abi() -> u32 {
    1
}

/// Zero denotes a missing label. Platform builds use this fixed-width ABI to
/// score the standard optical choices without crossing a language allocator.
#[unsafe(no_mangle)]
pub extern "C" fn study_choice_grade(answer: u16, key: u16) -> AnswerResult {
    let answer_unit = [answer];
    let key_unit = [key];
    answer_result(&answer_unit[..usize::from(answer != 0)], &key_unit[..usize::from(key != 0)])
}

#[cfg(target_arch = "wasm32")]
mod wasm {
    use super::{AnswerResult, answer_result};

    #[unsafe(no_mangle)]
    pub extern "C" fn study_labels_allocate(length: usize) -> *mut u16 {
        Box::into_raw(vec![0u16; length].into_boxed_slice()).cast::<u16>()
    }

    /// The buffer must be a live allocation from `study_labels_allocate` with
    /// exactly `length` UTF-16 units. The caller transfers ownership once.
    #[unsafe(no_mangle)]
    pub unsafe extern "C" fn study_labels_free(buffer: *mut u16, length: usize) {
        let slice = std::ptr::slice_from_raw_parts_mut(buffer, length);
        unsafe { drop(Box::from_raw(slice)) };
    }

    /// The buffer must be a live allocation holding the answer and key,
    /// adjacent in that order, with the supplied combined length.
    #[unsafe(no_mangle)]
    pub unsafe extern "C" fn study_answer_result(
        buffer: *const u16,
        length: usize,
        answer_length: usize,
    ) -> AnswerResult {
        let labels = unsafe { std::slice::from_raw_parts(buffer, length) };
        let (answer, key) = labels.split_at(answer_length);
        answer_result(answer, key)
    }
}

#[cfg(test)]
mod tests {
    use super::{AnswerResult::*, answer_result, study_choice_grade};

    #[test]
    fn native_optical_matrix_matches_shared_rules() {
        let labels = [0, 65, 66, 67, 68, 69];
        for answer in labels {
            for key in labels {
                let expected = if key == 0 { Unkeyed } else if answer == key { Correct } else { Incorrect };
                assert_eq!(study_choice_grade(answer, key), expected);
            }
        }
    }

    #[test]
    fn preserves_web_grading_rules() {
        for (answer, key, expected) in [
            ("A", "A", Correct),
            ("B", "A", Incorrect),
            ("A", "", Unkeyed),
            ("", "", Unkeyed),
            ("", "A", Incorrect),
            ("İ-2", "İ-2", Correct),
            ("İ-2", "İ-3", Incorrect),
            ("A", "a", Incorrect),
        ] {
            let answer: Vec<_> = answer.encode_utf16().collect();
            let key: Vec<_> = key.encode_utf16().collect();
            assert_eq!(answer_result(&answer, &key), expected);
        }
    }
}
