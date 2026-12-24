import StudyMemberRow from './StudyMemberRow';

import './StudyMemberList.css';

function StudyMemberList({ members = [], onMemberClick }) {
    // 사용자 본인
    const myMember = members.find((member) => member.me ?? member.isMe);

    // 다른 멤버: 달성률 내림차순 정렬
    const otherMembers = members
        .filter((member) => !(member.me ?? member.isMe))
        .sort((a, b) =>
            (b.achievementRate ?? 0) - (a.achievementRate ?? 0)
        );

    return (
        <>
        <section className="study-member-list" aria-label="스터디원 목록">
            {myMember && (
                <div className="study-member-self">
                    <StudyMemberRow 
                      member={myMember}
                      onMemberClick={onMemberClick}
                    />
                </div>
            )}

            {myMember && otherMembers.length > 0 && <div className="study-member-divider" />}

            <div className="study-member-others">
                {otherMembers.map((member) => (
                    <StudyMemberRow
                        key={member.studyMemberId}
                        member={member}
                        onMemberClick={onMemberClick}
                    />
                ))}
                {members.length === 0 && (
                    <p className="study-member-empty">해당 카테고리의 스터디원이 없습니다.</p>
                )}
            </div>
        </section>
        <p className="study-member-notice">
            스터디 탈퇴는 관리자에게 문의해 주세요.
        </p>
        </>
    );
}

export default StudyMemberList;
